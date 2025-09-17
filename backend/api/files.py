from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from bson import ObjectId
from datetime import datetime, timezone
from pathlib import Path
import os
import uuid

from api.auth import get_current_user
from database import db, STUDENT_RECORDS_COLL

router = APIRouter()

# Where files will be saved (relative to project root)
BASE_UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "uploads/docs"))
BASE_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

BASE_PROFILE_DIR = Path(os.getenv("UPLOAD_PROFILES_DIR", "uploads/profiles"))
BASE_PROFILE_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_DOC_TYPES = {"certificate", "qualification", "experience", "project", "other"}
ALLOWED_STATUS = {"pending", "verified", "rejected"}


# -------------------------
# Pydantic Models
# -------------------------
class DeleteFileRequest(BaseModel):
    doc_id: str
    student_id: Optional[str] = None  # allow admin/faculty to pass student_id


# -------------------------
# Utils
# -------------------------
def _now_utc():
    return datetime.now(timezone.utc)


def _to_objectid(s: str) -> ObjectId:
    try: return ObjectId(s)
    except Exception: raise HTTPException(status_code=400, detail=f"Invalid ObjectId: {s}")


def _normalize_file_url(path: Path) -> str:
    """Return forward-slash relative path to store in DB."""
    # store relative path like "uploads/docs/<student_id>/<filename>"
    return str(path.as_posix())


def _doc_entry_to_json(entry: Dict[str, Any]) -> Dict[str, Any]:
    """Convert ObjectId fields to strings in a document entry for JSON response."""
    out = {}
    for k, v in entry.items():
        if isinstance(v, ObjectId):
            out[k] = str(v)
        elif isinstance(v, dict):
            out[k] = _doc_entry_to_json(v)
        elif isinstance(v, list):
            out[k] = [_doc_entry_to_json(x) if isinstance(x, dict) else (str(x) if isinstance(x, ObjectId) else x) for x in v]
        else:
            out[k] = v
    return out


# -------------------------
# Routes
# -------------------------

@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    doc_type: str = Form(...),
    title: str = Form(...),
    issued_by: Optional[str] = Form(None),
    issue_date: Optional[str] = Form(None),
    expiry_date: Optional[str] = Form(None),
    status: Optional[str] = Form("pending"),
    student_id: Optional[str] = Form(None),
    user: dict = Depends(get_current_user),
):
    """
    Upload a student document and add it to studentrecords.documents.
    """
    try:
        if doc_type not in ALLOWED_DOC_TYPES:
            raise HTTPException(status_code=400, detail=f"Invalid doc_type. Allowed: {sorted(ALLOWED_DOC_TYPES)}")
        if status not in ALLOWED_STATUS:
            raise HTTPException(status_code=400, detail=f"Invalid status. Allowed: {sorted(ALLOWED_STATUS)}")

        # Determine target student
        if student_id:
            if user.get("role") == "student" and str(user["_id"]) != student_id:
                raise HTTPException(status_code=403, detail="Students may only upload to their own record")
            target_student_id = _to_objectid(student_id)
        else:
            if user.get("role") != "student":
                raise HTTPException(status_code=400, detail="Non-student users must provide student_id")
            target_student_id = user["_id"]

        # Save file
        student_dir = BASE_UPLOAD_DIR / str(target_student_id)
        student_dir.mkdir(parents=True, exist_ok=True)
        original_name = Path(file.filename).name
        unique_suffix = uuid.uuid4().hex[:10]
        timestamp = datetime.utcnow().strftime("%Y%m%d%H%M%S")
        safe_name = f"{timestamp}_{unique_suffix}_{original_name}"
        saved_path = student_dir / safe_name

        contents = await file.read()
        saved_path.write_bytes(contents)

        # Parse dates
        def parse_date(s: Optional[str]):
            if not s:
                return None
            try:
                return datetime.fromisoformat(s)
            except Exception:
                raise HTTPException(status_code=400, detail=f"Invalid ISO date: {s}")

        issue_dt = parse_date(issue_date)
        expiry_dt = parse_date(expiry_date)

        now = _now_utc()
        doc_id = ObjectId()
        doc_entry = {
            "doc_id": doc_id,
            "type": doc_type,
            "title": title,
            "file_url": _normalize_file_url(saved_path),
            "issued_by": issued_by,
            "issue_date": issue_dt,
            "expiry_date": expiry_dt,
            "status": status,
            "verified_by": None,
            "remarks": None,
            "uploaded_at": now,
        }

        # --- Fix conflict ---
        # Step 1: Ensure record exists without touching `documents`
        db[STUDENT_RECORDS_COLL].update_one(
            {"student_id": target_student_id},
            {
                "$setOnInsert": {
                    "student_id": target_student_id,
                    "resume_data": {"skills": [], "projects": [], "experiences": []},
                    "created_at": now,
                },
                "$set": {"updated_at": now},
            },
            upsert=True,
        )
        # Step 2: Push document
        db[STUDENT_RECORDS_COLL].update_one(
            {"student_id": target_student_id},
            {"$push": {"documents": doc_entry}},
        )

        return {"success": True, "message": "File uploaded", "document": _doc_entry_to_json(doc_entry)}

    except Exception as e:
        # Optional: cleanup file if error occurs
        try:
            if 'saved_path' in locals() and saved_path.exists():
                saved_path.unlink()
        except Exception:
            pass
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Upload failed: {e}")


@router.get("/docs")
async def list_documents(student_id: Optional[str] = None, username: Optional[str] = None, user: dict = Depends(get_current_user)):
    """
    Return the documents array for a student.
    - Students: if no student_id provided, return their docs.
    - Faculty/admin: may provide student_id or username.
    """
    target_student_oid = None
    if student_id:
        target_student_oid = _to_objectid(student_id)
    elif username:
        # find user by username and ensure role student
        u = db["users"].find_one({"username": username})
        if not u:
            raise HTTPException(status_code=404, detail="User not found")
        target_student_oid = u["_id"]
    else:
        # default to current user if student
        if user.get("role") != "student":
            raise HTTPException(status_code=400, detail="Provide student_id or username for non-student users")
        target_student_oid = user["_id"]

    # permission: students only fetch their own (already ensured by default); if user is student and tries other id, reject
    if user.get("role") == "student" and target_student_oid != user["_id"]:
        raise HTTPException(status_code=403, detail="Students can only view their own documents")

    rec = db[STUDENT_RECORDS_COLL].find_one({"student_id": target_student_oid})
    if not rec:
        return {"success": True, "documents": []}

    docs = rec.get("documents", [])
    docs_out = [_doc_entry_to_json(d) for d in docs]
    return {"success": True, "documents": docs_out}


@router.post("/delete")
async def delete_document(payload: DeleteFileRequest, user: dict = Depends(get_current_user)):
    """
    Delete a document by doc_id. Student may omit student_id (deletes from their own).
    Admin/faculty must provide student_id if deleting for another student.
    """
    if not payload.doc_id:
        raise HTTPException(status_code=400, detail="doc_id required")

    if payload.student_id:
        if user.get("role") == "student" and str(user["_id"]) != payload.student_id:
            raise HTTPException(status_code=403, detail="Students may only delete their own documents")
        target_student_oid = _to_objectid(payload.student_id)
    else:
        if user.get("role") != "student":
            raise HTTPException(status_code=400, detail="Non-student users must provide student_id")
        target_student_oid = user["_id"]

    doc_oid = _to_objectid(payload.doc_id)

    rec = db[STUDENT_RECORDS_COLL].find_one(
        {"student_id": target_student_oid, "documents.doc_id": doc_oid},
        {"documents.$": 1}
    )
    if not rec or "documents" not in rec or len(rec["documents"]) == 0:
        raise HTTPException(status_code=404, detail="Document not found")

    doc_entry = rec["documents"][0]
    file_url = doc_entry.get("file_url")
    res = db[STUDENT_RECORDS_COLL].update_one(
        {"student_id": target_student_oid},
        {"$pull": {"documents": {"doc_id": doc_oid}}, "$set": {"updated_at": _now_utc()}}
    )
    if res.modified_count == 0:
        raise HTTPException(status_code=500, detail="Failed to delete document from DB")

    try:
        p = Path(file_url)
        if not p.is_absolute():
            path_on_disk = Path.cwd() / p
        else:
            path_on_disk = p
        if path_on_disk.exists():
            path_on_disk.unlink()
        # After deleting file, check if user's folder is empty and delete if so
        user_folder = path_on_disk.parent
        if user_folder.exists() and user_folder.is_dir() and not any(user_folder.iterdir()):
            user_folder.rmdir()
    except Exception:
        return {"success": True, "message": "Document removed from DB but failed to delete file or folder (check server)", "doc_id": str(doc_oid)}

    return {"success": True, "message": "Document deleted", "doc_id": str(doc_oid)}

@router.post("/upload-profile")
async def upload_profile_picture(
    username: str = Form(...),
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user)
):
    """
    Upload a profile picture for a user.
    Stores the file as uploads/profiles/<username>.<ext>.
    """
    # permission check: user can only upload their own profile pic unless admin
    if user.get("role") != "admin" and username != user["username"]:
        raise HTTPException(status_code=403, detail="Cannot upload profile for another user")

    # extract extension
    ext = Path(file.filename).suffix  # includes the dot, e.g. ".jpg"
    filename = f"{username}{ext}"
    saved_path = BASE_PROFILE_DIR / filename

    # save file
    try:
        contents = await file.read()
        with open(saved_path, "wb") as f:
            f.write(contents)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save profile picture: {e}")

    # update user document in MongoDB
    res = db["users"].update_one(
        {"username": username},
        {"$set": {"profile.profile_picture": _normalize_file_url(saved_path)}}
    )
    if res.modified_count == 0:
        return {"success": False, "message": "Profile picture uploaded but DB not updated."}

    return {"success": True, "message": "Profile picture uploaded", "profile_picture": _normalize_file_url(saved_path)}

@router.post("/delete-profile")
async def delete_profile_picture(
    username: str = Form(...),
    user: dict = Depends(get_current_user)
):
    """
    Delete a user's profile picture from disk and MongoDB.
    """
    if user.get("role") != "admin" and username != user["username"]:
        raise HTTPException(status_code=403, detail="Cannot delete profile for another user")

    # find user
    u = db["users"].find_one({"username": username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    pic_path = u.get("profile", {}).get("profile_picture")
    if pic_path:
        try:
            p = Path(pic_path)
            if not p.is_absolute():
                p = Path.cwd() / p
            if p.exists():
                p.unlink()
        except Exception:
            pass

    db["users"].update_one({"username": username}, {"$set": {"profile.profile_picture": None}})

    return {"success": True, "message": "Profile picture deleted"}

