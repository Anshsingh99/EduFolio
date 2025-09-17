from pymongo import MongoClient
import os

MONGO_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
DB_NAME = os.getenv("MONGODB_DB", "student-management")

USERS_COLL = "Users"
STUDENT_RECORDS_COLL = "StudentRecords"
SOCIAL_INTERACTIONS_COLL = "SocialInteractions"
REPORTS_COLL = "Reports"
POSITIONS_COLL = "Positions"
GUIDANCE_COLL = "Guidance"
FACULTY_ACTIVITY_COLL = "FacultyActivity"

mongo_client = MongoClient(MONGO_URI)
db = mongo_client[DB_NAME]