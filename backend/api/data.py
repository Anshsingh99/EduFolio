from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from bson import ObjectId
from typing import Optional, Literal
from database import db
from api.auth import get_current_user

router = APIRouter()

# -------------------------
# Request Models
# -------------------------
class UserRequest(BaseModel):
    username: str

class SkillRequest(BaseModel):
    username: str
    name: str
    level: Optional[str] = None

class ProjectRequest(BaseModel):
    username: str
    title: str
    description: Optional[str] = None
    link: Optional[str] = None

class ExperienceRequest(BaseModel):
    username: str
    role: str
    company: str
    start_date: str
    end_date: Optional[str] = None
    description: Optional[str] = None

class UpdateDocumentStatusRequest(BaseModel):
    student_username: str = Field(..., description="Username of the student")
    doc_id: str = Field(..., description="ID of the document to update")
    new_status: Literal["pending", "verified", "rejected"] = Field(..., description="New status of the document")

class JobMatchRequest(BaseModel):
    username: str


# -------------------------
# Utils
# -------------------------
def oid_to_str(doc):
    """Recursively convert ObjectIds to strings."""
    if isinstance(doc, dict):
        return {k: oid_to_str(v) for k, v in doc.items()}
    if isinstance(doc, list):
        return [oid_to_str(x) for x in doc]
    if isinstance(doc, ObjectId):
        return str(doc)
    return doc


# -------------------------
# GET Endpoints (already there)
# -------------------------

@router.post("/studentrecords/get")
async def get_student_record(payload: UserRequest, user: dict = Depends(get_current_user)):
    u = db["Users"].find_one({"username": payload.username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    doc = db["StudentRecords"].find_one({"student_id": u["_id"]})
    if not doc:
        return {"success": True, "document": None}
    return {"success": True, "document": oid_to_str(doc)}

@router.get("/studentrecords/institute-documents")
async def get_institute_documents(user: dict = Depends(get_current_user)):
    teacher = db["Users"].find_one({"_id": user["_id"]})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    institute = teacher.get("profile", {}).get("institution")
    if not institute:
        raise HTTPException(status_code=400, detail="Teacher does not have an institute assigned")

    students = list(db["Users"].find({"profile.institution": institute, "role": "student"}))
    student_ids = [s["_id"] for s in students]

    student_records = list(db["StudentRecords"].find({"student_id": {"$in": student_ids}}))

    result = []
    for record in student_records:
        student = next((s for s in students if s["_id"] == record["student_id"]), None)
        if student:
            result.append({
                "student_name": student.get("profile", {}).get("name", ""),
                "student_username": student.get("username", ""),
                "documents": oid_to_str(record.get("documents", [])),
            })

    return {"success": True, "students_documents": result}

@router.post("/studentrecords/update-status")
async def update_document_status(payload: UpdateDocumentStatusRequest, user: dict = Depends(get_current_user)):
    # Fetch student by username
    student = db["Users"].find_one({"username": payload.student_username, "role": "student"})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Fetch student's document record
    record = db["StudentRecords"].find_one({"student_id": student["_id"]})
    if not record:
        raise HTTPException(status_code=404, detail="Student record not found")

    # Find the document to update
    doc_found = False
    for doc in record.get("documents", []):
        # Use doc_id instead of _id
        if str(doc.get("doc_id")) == payload.doc_id:
            doc["status"] = payload.new_status
            doc["verified_by"] = user["_id"]  # teacher who modified the status
            doc_found = True
            break

    if not doc_found:
        raise HTTPException(status_code=404, detail="Document not found")

    # Update the record in DB
    db["StudentRecords"].update_one(
        {"_id": record["_id"]},
        {"$set": {"documents": record["documents"]}}
    )

    return {"success": True, "message": f"Document status updated to {payload.new_status}"}


# -------------------------
# CRUD for Resume Data
# -------------------------

# --- Skills ---
@router.post("/studentrecords/skills/add")
async def add_skill(payload: SkillRequest, user: dict = Depends(get_current_user)):
    u = db["Users"].find_one({"username": payload.username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    db["StudentRecords"].update_one(
        {"student_id": u["_id"]},
        {"$push": {"resume_data.skills": {"name": payload.name, "level": payload.level}}},
        upsert=True
    )
    return {"success": True, "message": "Skill added"}

@router.post("/studentrecords/skills/delete")
async def delete_skill(payload: SkillRequest, user: dict = Depends(get_current_user)):
    u = db["Users"].find_one({"username": payload.username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    result = db["StudentRecords"].update_one(
        {"student_id": u["_id"]},
        {"$pull": {"resume_data.skills": {"name": payload.name}}}
    )
    return {"success": True, "message": "Skill removed"}


# # --- Projects ---
@router.post("/studentrecords/projects/add")
async def add_project(payload: ProjectRequest, user: dict = Depends(get_current_user)):
    u = db["Users"].find_one({"username": payload.username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    db["StudentRecords"].update_one(
        {"student_id": u["_id"]},
        {"$push": {"resume_data.projects": payload.dict(exclude={"username"})}},
        upsert=True
    )
    return {"success": True, "message": "Project added"}

# Delete project
@router.post("/studentrecords/projects/delete")
async def delete_project(payload: ProjectRequest, user: dict = Depends(get_current_user)):
    u = db["Users"].find_one({"username": payload.username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    db["StudentRecords"].update_one(
        {"student_id": u["_id"]},
        {"$pull": {"resume_data.projects": {"title": payload.title}}}
    )
    return {"success": True, "message": "Project removed"}


# # --- Experiences ---
# Add experience
@router.post("/studentrecords/experiences/add")
async def add_experience(payload: ExperienceRequest, user: dict = Depends(get_current_user)):
    u = db["Users"].find_one({"username": payload.username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    db["StudentRecords"].update_one(
        {"student_id": u["_id"]},
        {"$push": {"resume_data.experiences": payload.dict(exclude={"username"})}},
        upsert=True
    )
    return {"success": True, "message": "Experience added"}

# Delete experience
@router.post("/studentrecords/experiences/delete")
async def delete_experience(payload: ExperienceRequest, user: dict = Depends(get_current_user)):
    u = db["Users"].find_one({"username": payload.username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    db["StudentRecords"].update_one(
        {"student_id": u["_id"]},
        {"$pull": {"resume_data.experiences": {"role": payload.role, "company": payload.company}}}
    )
    return {"success": True, "message": "Experience removed"}


@router.post("/facultyactivity/get")
async def get_faculty_activity(payload: UserRequest, user: dict = Depends(get_current_user)):
    u = db["Users"].find_one({"username": payload.username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    doc = db["FacultyActivity"].find_one({"faculty_id": u["_id"]})
    return {"success": True, "document": oid_to_str(doc) if doc else None}

@router.post("/positions/get")
async def get_positions(payload: UserRequest, user: dict = Depends(get_current_user)):
    docs = list(db["Positions"].find({"applications.student_id": {"$exists": True}}))
    return {"success": True, "documents": [oid_to_str(d) for d in docs]}

@router.post("/guidance/get")
async def get_guidance(payload: UserRequest, user: dict = Depends(get_current_user)):
    u = db["Users"].find_one({"username": payload.username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    doc = db["Guidance"].find_one({"student_id": u["_id"]})
    return {"success": True, "document": oid_to_str(doc) if doc else None}

@router.post("/socialinteractions/get")
async def get_social(payload: UserRequest, user: dict = Depends(get_current_user)):
    u = db["Users"].find_one({"username": payload.username})
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    docs = list(db["SocialInteractions"].find({"participants.user_id": u["_id"]}))
    return {"success": True, "documents": [oid_to_str(d) for d in docs]}

@router.post("/reports/get")
async def get_reports(payload: UserRequest, user: dict = Depends(get_current_user)):
    docs = list(db["Reports"].find({"institution": {"$exists": True}}))
    return {"success": True, "documents": [oid_to_str(d) for d in docs]}

@router.post("/jobs/matched")
async def get_matched_jobs(payload: JobMatchRequest, user: dict = Depends(get_current_user)):
    # Step 1: Get the student
    student = db["Users"].find_one({"username": payload.username, "role": "student"})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Step 2: Get student skills
    student_record = db["StudentRecords"].find_one({"student_id": student["_id"]})
    if not student_record or "resume_data" not in student_record:
        return {"success": True, "jobs": []}

    student_skills = [s["name"] for s in student_record.get("resume_data", {}).get("skills", [])]

    # Step 3: Get all job positions
    jobs = list(db["Positions"].find({}))

    # Step 4: Match jobs with student skills
    matched_jobs = []
    for job in jobs:
        job_reqs = job.get("requirements", [])
        matched = list(set(student_skills) & set(job_reqs))  # intersection
        if matched:  # Only add if at least 1 skill matches
            job_dict = oid_to_str(job)
            job_dict["matched_skills"] = matched
            job_dict["match_count"] = len(matched)
            matched_jobs.append(job_dict)

    # Optional: Sort jobs by number of matched skills
    matched_jobs = sorted(matched_jobs, key=lambda j: j["match_count"], reverse=True)

    return {"success": True, "jobs": matched_jobs}