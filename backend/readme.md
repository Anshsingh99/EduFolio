# Backend for Student Management System

## Database Layout 

### MongoDB

1. Users Collection

Stores profiles for all account types (Student, Faculty, Company, Developer).

```json
{
  "_id": ObjectId,
  "role": "student" | "faculty" | "company" | "developer",
  "profile": {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+91-9999999999",
    "institution": "XYZ University",   // null for company
    "department": "IT",                // faculty/student
    "company_name": "TechCorp",        // only for company
    "designation": "HR Manager",       // only for company
    "bio": "Brief intro",
    "profile_picture": "url/to/image"
  },
  "settings": {
    "language": "en",
    "notifications": true,
    "resume_visibility": "public" | "private"
  },
  "created_at": ISODate,
  "updated_at": ISODate
}

```

2. StudentRecords Collection

Stores certificates, qualifications, achievements, and experiences uploaded by students.

```json
{
  "_id": ObjectId,
  "student_id": ObjectId,  // reference to Users._id
  "documents": [
    {
      "doc_id": ObjectId,
      "type": "certificate" | "qualification" | "experience" | "project" | "other",
      "title": "AWS Cloud Practitioner Certificate",
      "file_url": "uploads/docs/aws_certificate.pdf",
      "issued_by": "Amazon Web Services",
      "issue_date": ISODate,
      "expiry_date": ISODate,
      "status": "pending" | "verified" | "rejected",
      "verified_by": ObjectId, // Faculty ID
      "remarks": "Valid certificate, verified on 2025-05-01"
    }
  ],
  "resume_data": {
    "skills": ["Python", "Machine Learning", "React"],
    "projects": [
      {
        "title": "AI Resume Builder",
        "description": "Web app to generate resumes with AI",
        "link": "https://github.com/johndoe/project"
      }
    ],
    "experiences": [
      {
        "company": "TechCorp",
        "role": "Intern",
        "start_date": ISODate,
        "end_date": ISODate,
        "description": "Worked on backend API development"
      }
    ]
  },
  "created_at": ISODate,
  "updated_at": ISODate
}
```

3. FacultyActivity Collection

Tracks faculty validation activity & interactions.

```json
{
  "_id": ObjectId,
  "faculty_id": ObjectId,  // reference to Users._id
  "validated_docs": [
    {
      "doc_id": ObjectId,
      "student_id": ObjectId,
      "status": "verified" | "rejected",
      "remarks": "Details correct"
    }
  ],
  "counselling_sessions": [
    {
      "session_id": ObjectId,
      "student_id": ObjectId,
      "topic": "Career Guidance",
      "status": "scheduled" | "completed" | "cancelled",
      "scheduled_at": ISODate
    }
  ],
  "analytics": {
    "total_verified": 120,
    "pending_verifications": 15
  },
  "last_active": ISODate
}
```

4. Positions Collection (Jobs & Internships)

Companies post job/internship openings here.

```json
{
  "_id": ObjectId,
  "company_id": ObjectId,  // reference to Users._id
  "title": "Backend Developer Intern",
  "description": "Work on FastAPI backend for student platform",
  "requirements": ["Python", "FastAPI", "MongoDB"],
  "location": "Remote" | "Onsite - Pune",
  "type": "internship" | "full-time",
  "stipend": "15000 INR",
  "posted_at": ISODate,
  "applications": [
    {
      "student_id": ObjectId,
      "resume_snapshot": "url/to/pdf",
      "status": "applied" | "shortlisted" | "rejected" | "selected"
    }
  ]
}
```

5. Guidance Collection (RAG LLM-based Student Guide)

Tracks student progress, goals, and recommendations.

```json
{
  "_id": ObjectId,
  "student_id": ObjectId,
  "goals": ["Get internship in AI", "Publish research paper"],
  "progress": {
    "skills_completed": ["Python Basics", "ML Intro"],
    "progress_bar": 60
  },
  "recommendations": [
    {
      "type": "internship",
      "title": "AI Research Internship",
      "source": "Company Portal",
      "match_score": 0.82
    },
    {
      "type": "course",
      "title": "Deep Learning Specialization",
      "source": "Coursera"
    }
  ],
  "updated_at": ISODate
}
```

6. SocialInteractions Collection

For faculty-student interaction & counselling requests.

```json
{
  "_id": ObjectId,
  "interaction_type": "counselling" | "discussion" | "announcement",
  "participants": [
    { "user_id": ObjectId, "role": "student" },
    { "user_id": ObjectId, "role": "faculty" }
  ],
  "messages": [
    {
      "sender_id": ObjectId,
      "message": "Can you guide me on project selection?",
      "timestamp": ISODate
    }
  ],
  "status": "open" | "closed"
}
```

7. Reports Collection (For AICTE/NAAC Analytics)

Stores aggregate analytics reports.

```json
{
  "_id": ObjectId,
  "institution": "XYZ University",
  "report_type": "AICTE" | "NAAC" | "Custom",
  "data": {
    "students_total": 1200,
    "certificates_uploaded": 3500,
    "verified_certificates": 2800,
    "placements": 400,
    "internships": 600
  },
  "generated_at": ISODate
}
```

### SQLite
```sql
CREATE TABLE auth_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mongo_user_id TEXT UNIQUE NOT NULL, -- link to MongoDB _id
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    token_version INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```
