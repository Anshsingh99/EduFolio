import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { API_BASE_URL } from "@/api/client"
import AddDetailsModal from "./components/AddDetailsModal"

import {
  Upload,
  Share2,
  CheckCircle,
  Clock,
  XCircle,
  FileText,
  Award,
  Trophy,
  Target,
  Briefcase,
  TrendingUp,
  MapPin,
  Calendar,
  ExternalLink,
  Loader2,
  Trash2,
  AlertCircle,
  Plus
} from "lucide-react"


// Type definitions based on your backend
interface UserProfile {
  _id: string
  username: string
  role: string
  profile: {
    name: string
    email: string
    phone?: string
    institution?: string
    department?: string
    bio?: string
    profile_picture?: string
  }
  settings?: {
    language?: string
    notifications?: boolean
    resume_visibility?: string
  }
}

interface Document {
  doc_id: string
  type: string
  title: string
  file_url: string
  issued_by?: string
  issue_date?: string
  expiry_date?: string
  status: "pending" | "verified" | "rejected"
  verified_by?: string
  remarks?: string
  uploaded_at: string
}

interface DocumentUploadData {
  doc_type: string
  title: string
  issued_by?: string
  issue_date?: string
  expiry_date?: string
}

interface CareerSuggestion {
  role: string
  match: number
  description: string
  skills: string[]
  avgSalary: string
  growth: string
}

interface Internship {
  id: string
  company: string
  role: string
  location: string
  duration: string
  stipend: string
  skills: string[]
  deadline: string
  type: string
}

interface StudentRecord {
  _id: string
  student_id: string
  documents: any[]
  resume_data: {
    skills: Skill[]
    projects: Project[]
    experiences: Experience[]
  }
  created_at: string
  updated_at: string
}

interface Internship {
  _id: string
  title: string
  company_name?: string
  location: string
  type: "Remote" | "Hybrid" | "On-site"
  stipend?: string
  requirements: string[]
  matched_skills: string[]
  match_count: number
}


type Skill = {
  name: string;
  level?: string; // optional
};
type Project = {
  title: string;
  description?: string; // optional
  technologies?: string[]; // optional, list of technologies used
  link?: string; // optional, e.g., GitHub or live link
};
type Experience = {
  company: string;
  role: string;
  start_date: string; // e.g., "Jan 2024"
  end_date?: string; // optional, e.g., "Present" if still working
  description?: string[]; // optional list of bullet points
};


export default function StudentDashboard() {
  // State management
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [records, setRecords] = useState<StudentRecord | null>(null)
  const [careerSuggestions, setCareerSuggestions] = useState<CareerSuggestion[]>([])
  const [internships, setInternships] = useState<Internship[]>([])
  const [uploadingFile, setUploadingFile] = useState(false)
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  // Upload form state

  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadData, setUploadData] = useState<DocumentUploadData>({
    doc_type: "",
    title: "",
    issued_by: "",
    issue_date: "",
    expiry_date: "",
  })
  const [profilePicUrl, setProfilePicUrl] = useState<string | null>(null)
  // Fetch user data on mount
  useEffect(() => {
    fetchInitialData()
    getImage()
  }, [])

  const token = localStorage.getItem("access_token")

  const getImage = async ( ) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error("Failed to fetch user data")
      }

      const data = await response.json()

      let imgUrl: string | null = null

      if (data?.profile?.profile_picture) {
        if (
          data.profile.profile_picture.startsWith("http://") ||
          data.profile.profile_picture.startsWith("https://")
        ) {
          imgUrl = data.profile.profile_picture
        } else {
          imgUrl = `${API_BASE_URL}/uploads/profiles/${data.profile.profile_picture}`
        }
      } else if (data?.username) {
        imgUrl = `${API_BASE_URL}/uploads/profiles/${data.username}.jpg`
      }

      if (imgUrl) {
        const img = new Image()
        img.src = imgUrl
        img.onload = () => setProfilePicUrl(imgUrl)
        img.onerror = () => setProfilePicUrl(null)
      } else {
        setProfilePicUrl(null)
      }
    } catch (error) {
      console.error(error)
      setProfilePicUrl(null)
    }
  }

  const fetchInitialData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Parallel fetch all required data
      const [profile, docs, career, record, positions] = await Promise.all([
        fetchUserProfile(),
        fetchDocuments(),
        fetchCareerGuidance(),
        fetchStudentRecord(),
        fetchInternships(),
      ])

      setUserProfile(profile)
      setDocuments(docs)
      setCareerSuggestions(career)
      setRecords(record)
      setInternships(positions)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard data")
    } finally {
      setLoading(false)
    }
  }


  // API call functions - implement these in your api files
  const fetchUserProfile = async (): Promise<UserProfile> => {
    // Call your API endpoint: GET /api/users/me or similar
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    })
    if (!response.ok) throw new Error('Failed to fetch profile')
    return response.json()
  }


  const fetchDocuments = async (): Promise<Document[]> => {
    // Call your API endpoint: GET /api/upload/docs
    const response = await fetch(`${API_BASE_URL}/file/docs`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    })
    if (!response.ok) throw new Error('Failed to fetch documents')
    const data = await response.json()
    return data.documents || []
  }

  const fetchStudentRecord = async (): Promise<StudentRecord> => {
    // Step 1: Get user profile (to extract username)
    const profileResponse = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    })

    if (!profileResponse.ok) {
      throw new Error("Failed to fetch user profile")
    }

    const profileData = await profileResponse.json()
    const username = profileData.username // backend returns username here

    // Step 2: Fetch student record with username
    const response = await fetch(`${API_BASE_URL}/data/studentrecords/get`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({ username }),
    })

    if (!response.ok) {
      throw new Error("Failed to fetch student record")
    }

    const data = await response.json()
    return data.document as StudentRecord
  }

  const fetchCareerGuidance = async (): Promise<CareerSuggestion[]> => {
    // Call your guidance API endpoint
    // For now returning empty array - implement when backend is ready
    return []
  }

  const handleDeleteSkill = async (skill_name: string) => {
    try {
      // Get username from token
      const profileResponse = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      if (!profileResponse.ok) {
        throw new Error("Failed to fetch user profile")
      }

      const profileData = await profileResponse.json()
      const username = profileData.username

      console.log(username, skill_name);
      // Call delete API
      const res = await fetch(`${API_BASE_URL}/data/studentrecords/skills/delete`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ username, name: skill_name }),
      });

      const data = await res.json();
      if (data.success) {
        window.location.reload();
      }
    } catch (err) {
      console.error("Error deleting skill:", err);
    }
  };

  const handleDeleteProject = async (project_title: string) => {
    try {
      // Get username from token
      const profileResponse = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (!profileResponse.ok) {
        throw new Error("Failed to fetch user profile");
      }

      const profileData = await profileResponse.json();
      const username = profileData.username;

      console.log(username, project_title);

      // Call delete API
      const res = await fetch(`${API_BASE_URL}/data/studentrecords/projects/delete`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, title: project_title }),
      });

      const data = await res.json();
      if (data.success) {
        window.location.reload();
      }
    } catch (err) {
      console.error("Error deleting project:", err);
    }
  };

  const handleDeleteExperience = async (role: string, company: string) => {
    try {
      // Get username from token
      const profileResponse = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (!profileResponse.ok) {
        throw new Error("Failed to fetch user profile");
      }

      const profileData = await profileResponse.json();
      const username = profileData.username;

      console.log(username, role, company);

      // Call delete API
      const res = await fetch(`${API_BASE_URL}/data/studentrecords/experiences/delete`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, role, company }),
      });

      const data = await res.json();
      if (data.success) {
        window.location.reload();
      }
    } catch (err) {
      console.error("Error deleting experience:", err);
    }
  };

  const fetchInternships = async (): Promise<Internship[]> => {
    const token = localStorage.getItem("access_token")

    if (!token) throw new Error("No access token found")

    // 1. Get current user info
    const meResponse = await fetch(`${API_BASE_URL}/auth/me`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    })

    if (!meResponse.ok) throw new Error("Failed to fetch user info")
    const meData = await meResponse.json()
    const username = meData.username

    // 2. Fetch internships matched to user
    const jobsResponse = await fetch(`${API_BASE_URL}/data/jobs/matched`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ username }),
    })

    if (!jobsResponse.ok) throw new Error("Failed to fetch internships")
    const jobsData = await jobsResponse.json()

    return jobsData.jobs || []
  }


  const handleFileUpload = async () => {
    if (!uploadFile || !uploadData.doc_type || !uploadData.title) {
      setError("Please fill all required fields")
      return
    }

    setUploadingFile(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', uploadFile)
      formData.append('doc_type', uploadData.doc_type)
      formData.append('title', uploadData.title)
      if (uploadData.issued_by) formData.append('issued_by', uploadData.issued_by)
      if (uploadData.issue_date) formData.append('issue_date', uploadData.issue_date)
      if (uploadData.expiry_date) formData.append('expiry_date', uploadData.expiry_date)

      const response = await fetch(`${API_BASE_URL}/file/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      })

      if (!response.ok) throw new Error('Failed to upload document')

      // Refresh documents list
      const updatedDocs = await fetchDocuments()
      setDocuments(updatedDocs)

      // Reset form
      setUploadFile(null)
      setUploadData({
        doc_type: "",
        title: "",
        issued_by: "",
        issue_date: "",
        expiry_date: "",
      })

      // Clear file input
      const fileInput = document.getElementById('file-upload') as HTMLInputElement
      if (fileInput) fileInput.value = ''

      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setUploadingFile(false)
    }
  }

  const handleDeleteDocument = async (docId: string) => {
    setDeletingDocId(docId)
    setError(null)

    try {
      const response = await fetch(`${API_BASE_URL}/file/delete`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ doc_id: docId }),
      })

      if (!response.ok) throw new Error('Failed to delete document')

      // Remove from local state
      setDocuments(documents.filter(doc => doc.doc_id !== docId))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed")
    } finally {
      setDeletingDocId(null)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "verified":
        return (
          <Badge className="bg-green-900 text-green-300 border border-green-800 flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            Verified
          </Badge>
        )
      case "pending":
        return (
          <Badge className="bg-yellow-900 text-yellow-300 border border-yellow-800 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Pending
          </Badge>
        )
      case "rejected":
        return (
          <Badge className="bg-red-900 text-red-300 border border-red-800 flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Rejected
          </Badge>
        )
      default:
        return null
    }
  }

  const getStatusProgress = (status: string) => {
    switch (status) {
      case "verified":
        return 100
      case "pending":
        return 50
      case "rejected":
        return 25
      default:
        return 0
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p>Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-gray-100 p-3 sm:p-4 lg:p-6">
      <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6">
        {/* Error Alert */}
        {error && (
          <Alert className="bg-red-900/20 border-red-800 text-red-300">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Profile Header */}
        <Card className="bg-neutral-900 border border-neutral-800">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
              <Avatar className="w-16 h-16 sm:w-20 sm:h-20 mx-auto sm:mx-0">
                <AvatarImage
                  src={profilePicUrl || "/placeholder.svg"}
                  alt={userProfile?.profile?.name || "User"}
                />
                <AvatarFallback className="text-base sm:text-lg font-semibold bg-neutral-700 text-gray-100">
                  {userProfile?.profile?.name?.split(" ").map(n => n[0]).join("") || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-center sm:text-left">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-100">
                  {userProfile?.profile?.name || "Loading..."}
                </h1>
                <p className="text-sm sm:text-base text-gray-300">
                  {userProfile?.profile?.institution || "Institution"}
                </p>
                <p className="text-xs sm:text-sm text-gray-400">
                  {userProfile?.profile?.department || "Department"}
                </p>
                <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-2 sm:space-y-0 sm:space-x-2 mt-2">
                  <Badge variant="outline" className="bg-neutral-800 text-gray-300 border-neutral-700">
                    {userProfile?.role || "Student"}
                  </Badge>
                  <span className="text-xs sm:text-sm text-gray-400">
                    {userProfile?.profile?.email || ""}
                  </span>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
                <Button
                  variant="default"
                  className="bg-gray-600 hover:bg-gray-700 text-white text-sm"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share Portfolio
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs Section */}
        <Tabs defaultValue="portfolio" className="space-y-4 sm:space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 h-auto bg-neutral-900 border border-neutral-800 rounded">
            <TabsTrigger value="portfolio" className="text-xs sm:text-sm py-2 text-gray-100">
              Portfolio
            </TabsTrigger>
            <TabsTrigger value="career" className="text-xs sm:text-sm py-2 text-gray-100">
              Career Guide
            </TabsTrigger>
            <TabsTrigger value="internships" className="text-xs sm:text-sm py-2 text-gray-100">
              Internships
            </TabsTrigger>
            <TabsTrigger value="upload" className="text-xs sm:text-sm py-2 text-gray-100">
              Upload
            </TabsTrigger>
            <TabsTrigger value="status" className="text-xs sm:text-sm py-2 text-gray-100">
              Status
            </TabsTrigger>
          </TabsList>

          {/* Portfolio Tab */}
          <TabsContent value="portfolio" className="space-y-8">

            {/* Documents Section */}
            <section>
              <h2 className="text-xl font-semibold text-gray-100 mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-gray-400" /> Verified Documents
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {records?.documents
                  ?.filter((doc) => doc.status === "verified")
                  .map((doc) => (
                    <Card
                      key={doc.doc_id}
                      className="hover:shadow-md transition-shadow bg-neutral-900 border border-neutral-800"
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-gray-200">{doc.title}</span>
                          {getStatusBadge(doc.status)}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-gray-300 mb-2">Type: {doc.type}</p>
                        {doc.issued_by && (
                          <p className="text-sm text-gray-300 mb-2">
                            Issued by: {doc.issued_by}
                          </p>
                        )}
                        {doc.issue_date && (
                          <p className="text-xs text-gray-400">
                            Issued: {new Date(doc.issue_date).toLocaleDateString()}
                          </p>
                        )}
                        {doc.file_url && (
                          <a
                            href={`${API_BASE_URL}/${doc.file_url}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:underline text-sm"
                          >
                            View Document
                          </a>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                {records?.documents?.filter((doc) => doc.status === "verified").length === 0 && (
                  <div className="col-span-full text-center py-12">
                    <Trophy className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                    <p className="text-gray-400">
                      No verified documents yet. Upload your achievements to get started!
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Skills Section */}
            <section>
              <h2 className="text-xl font-semibold text-gray-100 mb-4">Skills</h2>
              {(records?.resume_data.skills ?? []).length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {(records?.resume_data.skills ?? []).map((skill: Skill, idx) => (
                    <div key={idx} className="relative group">
                      {/* Skill badge */}
                      <span className="px-3 py-1 bg-neutral-800 text-gray-200 text-sm rounded-full border border-neutral-700">
                        {skill.name}
                        {skill.level ? ` (${skill.level})` : ""}
                      </span>

                      {/* Delete button */}
                      <button
                        onClick={() => handleDeleteSkill(skill.name)}
                        className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center bg-gray-700 text-white text-xs rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                      >
                        -
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400">No skills added yet.</p>
              )}
            </section>


            {/* Projects Section */}
            <section>
              <h2 className="text-xl font-semibold text-gray-100 mb-4">Projects</h2>
              {(records?.resume_data.projects ?? []).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(records?.resume_data.projects ?? []).map((proj, idx) => (
                    <Card
                      key={idx}
                      className="relative hover:shadow-md transition-shadow bg-neutral-900 border border-neutral-800"
                    >
                      {/* Delete button */}
                      <button
                        onClick={() => handleDeleteProject(proj.title)} // your delete handler
                        className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center bg-gray-700 text-white rounded-full opacity-0 hover:opacity-100 transition-opacity duration-200"
                      >
                        -
                      </button>

                      <CardHeader>
                        <h3 className="font-semibold text-gray-200">{proj.title}</h3>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-gray-300 mb-2">{proj.description}</p>
                        {proj.link && (
                          <a
                            href={proj.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:underline text-sm"
                          >
                            View Project
                          </a>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400">No projects added yet.</p>
              )}
            </section>

            {/* Experience Section */}
            <section>
              <h2 className="text-xl font-semibold text-gray-100 mb-4">Experience</h2>
              {(records?.resume_data.experiences ?? []).length > 0 ? (
                <div className="space-y-4">
                  {(records?.resume_data.experiences ?? []).map((exp, idx) => (
                    <Card
                      key={idx}
                      className="relative hover:shadow-md transition-shadow bg-neutral-900 border border-neutral-800"
                    >
                      <CardHeader>
                        <h3 className="font-semibold text-gray-200">{exp.role}</h3>
                        <p className="text-sm text-gray-400">{exp.company}</p>
                      </CardHeader>

                      {/* Delete button */}
                      <button
                        onClick={() => handleDeleteExperience(exp.role, exp.company)} // your delete handler
                        className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center bg-gray-700 text-white rounded-full opacity-0 hover:opacity-100 transition-opacity duration-200"
                      >
                        -
                      </button>

                      <CardContent>
                        {exp.start_date && (
                          <p className="text-xs text-gray-400">
                            {new Date(exp.start_date).toLocaleDateString()} –{" "}
                            {exp.end_date ? new Date(exp.end_date).toLocaleDateString() : "Present"}
                          </p>
                        )}
                        {exp.description && (
                          <p className="text-sm text-gray-300 mt-2">{exp.description}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400">No experience added yet.</p>
              )}
            </section>

          </TabsContent>


          {/* Career Guidance Tab */}
          <TabsContent value="career" className="space-y-4">
            <Card className="bg-neutral-900 border border-neutral-800">
              <CardHeader>
                <CardTitle className="text-white sm:text-xl flex items-center">
                  <Target className="w-5 h-5 mr-2 text-gray-400" />
                  Career Guidance
                </CardTitle>
                <CardDescription className="text-sm text-gray-300">
                  Personalized career recommendations based on your profile and skills
                </CardDescription>
              </CardHeader>
              <CardContent>
                {careerSuggestions.length > 0 ? (
                  <div className="space-y-4">
                    {careerSuggestions.map((career, index) => (
                      <Card key={index} className="border-l-4 border-l-gray-600 bg-neutral-900 border border-neutral-800">
                        <CardContent className="p-4">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between space-y-3 sm:space-y-0">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-2">
                                <h3 className="text-lg font-semibold text-gray-100">{career.role}</h3>
                                <Badge className="bg-green-900 text-green-300">{career.match}% Match</Badge>
                              </div>
                              <p className="text-sm text-gray-300 mb-3">{career.description}</p>
                              <div className="space-y-2">
                                <div className="flex flex-wrap gap-2">
                                  {career.skills.map((skill, skillIndex) => (
                                    <Badge key={skillIndex} variant="outline" className="text-xs border-neutral-700 text-gray-200">
                                      {skill}
                                    </Badge>
                                  ))}
                                </div>
                                <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0 sm:space-x-4 text-sm text-gray-300">
                                  <span className="flex items-center">
                                    <TrendingUp className="w-4 h-4 mr-1 text-gray-300" />
                                    Growth: {career.growth}
                                  </span>
                                  <span>Avg Salary: {career.avgSalary}</span>
                                </div>
                              </div>
                            </div>
                            <Button className="bg-gray-600 hover:bg-gray-700 text-white">
                              Learn More
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Target className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                    <p className="text-gray-400">Career guidance will be available soon</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Internship Recommendations Tab */}
          <TabsContent value="internships" className="space-y-4">
            <Card className="bg-neutral-900 border border-neutral-800">
              <CardHeader>
                <CardTitle className="text-white sm:text-xl flex items-center">
                  <Briefcase className="w-5 h-5 mr-2 text-gray-400" />
                  Recommended Internships
                </CardTitle>
                <CardDescription className="text-sm text-gray-300">
                  Internship opportunities matching your skills and interests
                </CardDescription>
              </CardHeader>
              <CardContent>
                {internships.length > 0 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {internships.map((internship) => (
                      <Card
                        key={internship._id}
                        className="hover:shadow-md transition-shadow bg-neutral-900 border border-neutral-800"
                      >
                        <CardContent className="p-4">
                          <div className="space-y-3">
                            {/* Title & Company */}
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className="font-semibold text-gray-100">
                                  {internship.title}
                                </h3>
                                <p className="text-sm text-gray-300">
                                  {internship.company_name || "Unknown Company"}
                                </p>
                              </div>
                              <Badge
                                variant="outline"
                                className={
                                  internship.type === "Remote"
                                    ? "bg-green-900 text-green-300 border-green-800"
                                    : internship.type === "Hybrid"
                                      ? "bg-blue-900 text-blue-300 border-blue-800"
                                      : "bg-orange-900 text-orange-300 border-orange-800"
                                }
                              >
                                {internship.type}
                              </Badge>
                            </div>

                            {/* Location + stipend */}
                            <div className="space-y-2 text-sm text-gray-300">
                              <div className="flex items-center">
                                <MapPin className="w-4 h-4 mr-2 text-gray-300" />
                                {internship.location}
                              </div>
                              <div className="flex items-center">
                                <Calendar className="w-4 h-4 mr-2 text-gray-300" />
                                {internship.stipend || "Unpaid"}
                              </div>
                            </div>

                            {/* Skills Required */}
                            <div className="flex flex-wrap gap-1">
                              {internship.requirements.map(
                                (skill: string, skillIndex: number) => (
                                  <Badge
                                    key={skillIndex}
                                    variant="outline"
                                    className={`text-xs border-neutral-700 ${internship.matched_skills.includes(skill)
                                      ? "bg-green-800 text-green-200 border-green-700"
                                      : "text-gray-200"
                                      }`}
                                  >
                                    {skill}
                                  </Badge>
                                )
                              )}
                            </div>

                            {/* Apply button */}
                            <div className="flex items-center justify-between pt-2">
                              <span className="text-xs text-gray-400">
                                Matched {internship.match_count} skill
                                {internship.match_count !== 1 && "s"}
                              </span>
                              <Button
                                size="sm"
                                className="bg-gray-600 hover:bg-gray-700 text-white"
                              >
                                <ExternalLink className="w-3 h-3 mr-1" />
                                Apply
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Briefcase className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                    <p className="text-gray-400">
                      No internship recommendations available yet
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>


          {/* Upload Certificate Tab */}
          <TabsContent value="upload">
            <Card className="bg-neutral-900 border border-neutral-800">
              <CardHeader>
                <CardTitle className="text-white sm:text-xl">Upload New Certificate</CardTitle>
                <CardDescription className="text-sm text-gray-300">
                  Upload your achievement documents for verification
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="certificate-title" className="text-white">
                      Certificate Title <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="certificate-title"
                      placeholder="e.g., Computer Science Degree"
                      className="bg-neutral-800 border-neutral-700 text-gray-100 placeholder:text-gray-500"
                      value={uploadData.title}
                      onChange={(e) => setUploadData({ ...uploadData, title: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category" className="text-white">
                      Category <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={uploadData.doc_type}
                      onValueChange={(value) => setUploadData({ ...uploadData, doc_type: value })}
                    >
                      <SelectTrigger className="bg-neutral-800 border-neutral-700 text-gray-100">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent className="bg-neutral-900 border border-neutral-700 text-gray-100">
                        <SelectItem value="certificate">Certificate</SelectItem>
                        <SelectItem value="qualification">Qualification</SelectItem>
                        <SelectItem value="experience">Experience</SelectItem>
                        <SelectItem value="project">Project</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="issued-by" className="text-white">Issued By</Label>
                    <Input
                      id="issued-by"
                      placeholder="e.g., Mumbai University"
                      className="bg-neutral-800 border-neutral-700 text-gray-100 placeholder:text-gray-500"
                      value={uploadData.issued_by}
                      onChange={(e) => setUploadData({ ...uploadData, issued_by: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="issue-date" className="text-white">Issue Date</Label>
                    <Input
                      id="issue-date"
                      type="date"
                      className="bg-neutral-800 border-neutral-700 text-gray-100"
                      value={uploadData.issue_date}
                      onChange={(e) => setUploadData({ ...uploadData, issue_date: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="file-upload" className="text-white">
                    Upload Document <span className="text-red-500">*</span>
                  </Label>
                  <div className="border-2 border-dashed border-neutral-700 rounded-lg p-4 sm:p-6 text-center hover:border-gray-600 transition-colors">
                    <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-xs sm:text-sm text-gray-400 mb-2">
                      Drag and drop your file here, or click to browse
                    </p>
                    <p className="text-xs text-gray-400">Supports PDF, JPG, PNG (Max 10MB)</p>
                    <Input
                      id="file-upload"
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                    />
                    <Button
                      variant="outline"
                      className="mt-2 bg-transparent border-neutral-700 text-gray-200"
                      onClick={() => document.getElementById("file-upload")?.click()}
                    >
                      Choose File
                    </Button>
                  </div>
                  {uploadFile && <p className="text-sm text-green-400">Selected: {uploadFile.name}</p>}
                </div>
                <Button
                  className="w-full bg-gray-600 hover:bg-gray-700 text-white disabled:opacity-50"
                  onClick={handleFileUpload}
                  disabled={uploadingFile || !uploadFile || !uploadData.title || !uploadData.doc_type}
                >
                  {uploadingFile ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Submit for Verification
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Status Tracker Tab */}
          <TabsContent value="status">
            <Card className="bg-neutral-900 border border-neutral-800">
              <CardHeader>
                <CardTitle className="text-white sm:text-xl">Certificate Status Tracker</CardTitle>
                <CardDescription className="text-sm text-gray-300">
                  Track the verification progress of your uploaded documents
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 sm:space-y-6">
                  {documents.map((cert) => (
                    <div key={cert.doc_id} className="border rounded-lg p-3 sm:p-4 space-y-3 border-neutral-800 bg-neutral-900">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                        <div>
                          <h3 className="font-semibold text-gray-100 text-sm sm:text-base">{cert.title}</h3>
                          <span className="text-xs text-gray-400 block mt-1">
                            Issued by: {cert.issued_by}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          {getStatusBadge(cert.status)}
                          {deletingDocId === cert.doc_id ? (
                            <Button size="sm" className="bg-red-700 hover:bg-red-800 text-white" disabled>
                              <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                              Deleting...
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              className="bg-red-700 hover:bg-red-800 text-white"
                              onClick={() => handleDeleteDocument(cert.doc_id)}
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Delete
                            </Button>
                          )}
                        </div>
                      </div>
                      <Progress
                        value={getStatusProgress(cert.status)}
                        className="h-2 rounded bg-neutral-800"
                      />
                      <div className="text-xs text-gray-400 flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-1 sm:space-y-0">
                        <span>Uploaded on: {new Date(cert.uploaded_at).toLocaleDateString()}</span>
                        {cert.remarks && <span>Remarks: {cert.remarks}</span>}
                      </div>
                    </div>
                  ))}
                  {documents.length === 0 && (
                    <div className="text-center py-8">
                      <Clock className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                      <p className="text-gray-400">No documents uploaded yet</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Floating Add Button */}
      <div className="fixed bottom-4 right-4">
        <Button
          onClick={() => setOpen(true)}
          className="rounded-full w-12 h-12 flex items-center justify-center shadow-lg bg-neutral-800 hover:bg-neutral-700"
        >
          <Plus className="w-6 h-6 text-white" />
        </Button>
      </div>

      <AddDetailsModal
        open={open}
        onClose={() => setOpen(false)}
        token={token}
        refreshData={fetchStudentRecord}
        userData={fetchUserProfile}
      />
    </div>
  )
}