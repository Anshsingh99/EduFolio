from fastapi import APIRouter, Depends, HTTPException, status, Request
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime, timedelta, timezone
from argon2 import PasswordHasher
from bson import ObjectId
from database import db, USERS_COLL, STUDENT_RECORDS_COLL
import os
import jwt
import sqlite3

# -----------------------------------------------------------------------------
# Config
# -----------------------------------------------------------------------------
router = APIRouter()

# TODO: Move MongoDB config to separate config file ( DONE )

# MONGO_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
# DB_NAME = os.getenv("MONGODB_DB", "student-management")
# USERS_COLL = "Users"
# STUDENT_RECORDS_COLL = "StudentRecords"
# mongo_client = MongoClient(MONGO_URI)
# db = mongo_client[DB_NAME]

SQLITE_DB = os.getenv("SQLITE_DB", "database/auth.db")
conn = sqlite3.connect(SQLITE_DB, check_same_thread=False)
cursor = conn.cursor()

cursor.execute("""
CREATE TABLE IF NOT EXISTS auth_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mongo_user_id TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    token_version INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
""")
conn.commit()

SECRET_KEY = os.getenv("JWT_SECRET", "temp-secret-i-will-change-one-day")
ALGORITHM = os.getenv("JWT_ALG", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_MIN", "15"))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_DAYS", "7"))

# -----------------------------------------------------------------------------
# Pydantic Schemas
# -----------------------------------------------------------------------------
class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=32)
    password: str = Field(..., min_length=8, max_length=128)
    role: str = Field(..., pattern="^(student|faculty|company|developer)$")

    name: str
    email: EmailStr
    phone: str = Field(..., min_length=10, max_length=15)

    institution: Optional[str] = None
    department: Optional[str] = None
    company_name: Optional[str] = None
    designation: Optional[str] = None

    bio: Optional[str] = None
    profile_picture: Optional[str] = None  # URL or filename

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int

class UserProfile(BaseModel):
    name: str
    email: EmailStr
    phone: str
    institution: Optional[str] = None
    department: Optional[str] = None
    company_name: Optional[str] = None
    designation: Optional[str] = None
    bio: Optional[str] = None
    profile_picture: Optional[str] = None

class UserPublic(BaseModel):
    id: str
    username: str
    role: str
    profile: UserProfile
    created_at: datetime

class UpdateAccountRequest(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    institution: Optional[str] = None
    department: Optional[str] = None
    company_name: Optional[str] = None
    designation: Optional[str] = None
    bio: Optional[str] = None
    profile_picture: Optional[str] = None

# -----------------------------------------------------------------------------
# Utils
# -----------------------------------------------------------------------------
ph = PasswordHasher()
def hash_password(password: str) -> str: return ph.hash(password)
def verify_password(plain_password: str, hashed_password: str) -> bool:
    try: return ph.verify(hashed_password, plain_password)
    except Exception: return False

def _now_utc() -> datetime: return datetime.now(timezone.utc)

def create_access_token(*, user_id: str, username: str, token_version: int) -> str:
    expire = _now_utc() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": user_id, "usr": username, "ver": token_version,
               "type": "access", "exp": expire, "iat": _now_utc()}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def create_refresh_token(*, user_id: str, username: str, token_version: int) -> str:
    expire = _now_utc() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {"sub": user_id, "usr": username, "ver": token_version,
               "type": "refresh", "exp": expire, "iat": _now_utc()}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def decode_token(token: str) -> dict:
    try: return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

def user_doc_to_public(user: dict) -> UserPublic:
    profile = user.get("profile", {})
    return UserPublic(
        id=str(user.get("_id")),
        username=user.get("username"),
        role=user.get("role"),
        profile=UserProfile(
            name=profile.get("name"),
            email=profile.get("email"),
            phone=profile.get("phone"),
            institution=profile.get("institution"),
            department=profile.get("department"),
            company_name=profile.get("company_name"),
            designation=profile.get("designation"),
            bio=profile.get("bio"),
            profile_picture=profile.get("profile_picture"),
        ),
        created_at=user.get("created_at")
    )

# -----------------------------------------------------------------------------
# Dependencies
# -----------------------------------------------------------------------------
async def get_current_user(request: Request) -> dict:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing bearer token")

    token = auth_header.split(" ", 1)[1]
    payload = decode_token(token)
    if payload.get("type") != "access":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not an access token")

    user_id = payload.get("sub")
    token_version = payload.get("ver", 0)

    cursor.execute("SELECT token_version FROM auth_users WHERE mongo_user_id = ?", (user_id,))
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    if row[0] != token_version:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token revoked")

    user = db[USERS_COLL].find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Profile not found")

    return user

# -----------------------------------------------------------------------------
# Routes
# -----------------------------------------------------------------------------

# -------------------- REGISTER -------------------- #
@router.post("/register", response_model=UserPublic, status_code=201)
async def register(payload: RegisterRequest):
    existing = db[USERS_COLL].find_one({
        "$or": [
            {"username": payload.username},
            {"profile.email": payload.email},
            {"profile.phone": payload.phone}
        ]
    })
    if existing:
        raise HTTPException(status_code=409, detail="User already exists with given username/email/phone")

    user_doc = {
        "role": payload.role,
        "username": payload.username,
        "profile": {
            "name": payload.name,
            "email": payload.email,
            "phone": payload.phone,
            "institution": payload.institution if payload.role in ["student", "faculty"] else None,
            "department": payload.department if payload.role in ["student", "faculty"] else None,
            "company_name": payload.company_name if payload.role == "company" else None,
            "designation": payload.designation if payload.role == "company" else None,
            "bio": payload.bio or "",  # USE BIO FROM PAYLOAD
            "profile_picture": payload.profile_picture or None,  # USE PROFILE PIC FROM PAYLOAD
        },
        "settings": {
            "language": "en",
            "notifications": True,
            "resume_visibility": "private",
        },
        "created_at": _now_utc(),
        "updated_at": _now_utc(),
    }
    res = db[USERS_COLL].insert_one(user_doc)
    mongo_id = str(res.inserted_id)

    cursor.execute(
        "INSERT INTO auth_users (mongo_user_id, username, password_hash) VALUES (?, ?, ?)",
        (mongo_id, payload.username, hash_password(payload.password))
    )
    conn.commit()

    if payload.role == "student":
        student_doc = {
            "student_id": ObjectId(mongo_id),
            "documents": [],
            "resume_data": {
                "skills": [],
                "projects": [],
                "experiences": []
            },
            "created_at": _now_utc(),
            "updated_at": _now_utc()
        }
        db[STUDENT_RECORDS_COLL].insert_one(student_doc)

    user_doc["_id"] = res.inserted_id
    return user_doc_to_public(user_doc)


# -------------------- LOGIN -------------------- #
@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest):
    cursor.execute("SELECT mongo_user_id, password_hash, token_version FROM auth_users WHERE username = ?", (payload.username,))
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    mongo_user_id, password_hash, token_version = row
    if not verify_password(payload.password, password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")

    user = db[USERS_COLL].find_one({"_id": ObjectId(mongo_user_id)})
    if not user:
        raise HTTPException(status_code=401, detail="Profile not found")

    access_token = create_access_token(user_id=mongo_user_id, username=payload.username, token_version=token_version)
    refresh_token = create_refresh_token(user_id=mongo_user_id, username=payload.username, token_version=token_version)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


# -------------------- UPDATE -------------------- #
@router.put("/update", response_model=UserPublic)
async def update_account(payload: UpdateAccountRequest, user: dict = Depends(get_current_user)):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    updates_prefixed = {f"profile.{k}": v for k, v in updates.items()}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")

    if "email" in updates:
        existing = db[USERS_COLL].find_one({"profile.email": updates["email"], "_id": {"$ne": user["_id"]}})
        if existing:
            raise HTTPException(status_code=409, detail="Email already in use")
    if "phone" in updates:
        existing = db[USERS_COLL].find_one({"profile.phone": updates["phone"], "_id": {"$ne": user["_id"]}})
        if existing:
            raise HTTPException(status_code=409, detail="Phone number already in use")

    db[USERS_COLL].update_one({"_id": user["_id"]}, {"$set": updates_prefixed})
    user["profile"].update(updates)
    return user_doc_to_public(user)


# -------------------- DELETE -------------------- #
@router.delete("/delete")
async def delete_account(user: dict = Depends(get_current_user)):
    db[USERS_COLL].delete_one({"_id": user["_id"]})
    cursor.execute("DELETE FROM auth_users WHERE mongo_user_id = ?", (str(user["_id"]),))
    conn.commit()
    return {"message": "Account deleted successfully"}


# -------------------- REFRESH -------------------- #
@router.post("/refresh", response_model=TokenResponse)
async def refresh_token_endpoint(request: Request):
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")

    token = auth_header.split(" ", 1)[1]
    payload = decode_token(token)

    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Not a refresh token")

    mongo_user_id = payload.get("sub")
    username = payload.get("usr")
    token_version = payload.get("ver", 0)

    cursor.execute("SELECT token_version FROM auth_users WHERE mongo_user_id = ?", (mongo_user_id,))
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="User not found")
    if row[0] != token_version:
        raise HTTPException(status_code=401, detail="Refresh token revoked")

    new_access_token = create_access_token(user_id=mongo_user_id, username=username, token_version=token_version)
    new_refresh_token = create_refresh_token(user_id=mongo_user_id, username=username, token_version=token_version)

    return TokenResponse(
        access_token=new_access_token,
        refresh_token=new_refresh_token,
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


# -------------------- LOGOUT -------------------- #
@router.post("/logout")
async def logout(user: dict = Depends(get_current_user)):
    cursor.execute("UPDATE auth_users SET token_version = token_version + 1 WHERE mongo_user_id = ?", (str(user["_id"]),))
    conn.commit()
    return {"message": "Logged out successfully. All tokens revoked."}

# -------------------- GET CURRENT USER -------------------- #
@router.get("/me", response_model=UserPublic)
async def get_me(user: dict = Depends(get_current_user)):
    return user_doc_to_public(user)
