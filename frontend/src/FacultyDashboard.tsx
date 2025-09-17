import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { API_BASE_URL } from "@/api/client"

import {
  Share2,
  Loader2,
  AlertCircle,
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

type DocumentWithStudent = {
  doc_id: string
  type: string
  title: string
  file_url?: string
  issued_by?: string
  issue_date?: string
  expiry_date?: string
  status: string
  verified_by?: string
  remarks?: string
  student_name: string
  student_username: string
}


export default function StudentDashboard() {
  // State management
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [documents, setDocuments] = useState<DocumentWithStudent[]>([])

  // Fetch user data on mount
  useEffect(() => {
    fetchInitialData()
  }, [])

  const fetchInitialData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Parallel fetch all required data
      const [profile, docs] = await Promise.all([
        fetchUserProfile(),
        fetchDocuments(),
      ])

      setUserProfile(profile)
      setDocuments(docs)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard data")
    } finally {
      setLoading(false)
    }
  }

  // API call functions - implement these in your api files
  const token = localStorage.getItem("access_token")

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

  const updateDocumentStatus = async (student_username: string, doc_id: string, new_status: "pending" | "verified" | "rejected") => {
    const response = await fetch(`${API_BASE_URL}/data/studentrecords/update-status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ student_username, doc_id, new_status }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to update document status');
    }

    // Refresh documents after status update
    const updatedDocs = await fetchDocuments();
    setDocuments(updatedDocs);
  };

  const fetchDocuments = async (): Promise<DocumentWithStudent[]> => {
    const response = await fetch(`${API_BASE_URL}/data/studentrecords/institute-documents`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    })

    if (!response.ok) throw new Error('Failed to fetch documents')

    const data = await response.json()

    if (!data.success) throw new Error('Failed to fetch documents: success=false')

    // Flatten documents with student info
    const documents: DocumentWithStudent[] = []
    data.students_documents.forEach((student: any) => {
      student.documents.forEach((doc: any) => {
        documents.push({
          ...doc,
          student_name: student.student_name,
          student_username: student.student_username,
        })
      })
    })
    console.log(documents)
    return documents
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
                  src={userProfile?.profile?.profile_picture || "/placeholder.svg"}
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
        <Tabs defaultValue="pending" className="space-y-4 sm:space-y-6">
          <TabsList className="grid w-full grid-cols-3 h-auto bg-neutral-900 border border-neutral-800 rounded">
            <TabsTrigger value="verified" className="text-xs sm:text-sm py-2 text-gray-100">
              Verified
            </TabsTrigger>
            <TabsTrigger value="pending" className="text-xs sm:text-sm py-2 text-gray-100">
              Pending
            </TabsTrigger>
            <TabsTrigger value="rejected" className="text-xs sm:text-sm py-2 text-gray-100">
              Rejected
            </TabsTrigger>
          </TabsList>

          {/* Pending Documents */}
          <TabsContent value="pending" className="space-y-4">
            {documents
              .filter((doc) => doc.status === "pending")
              .map((doc) => (
                <Card key={doc.doc_id} className="bg-neutral-900 border border-neutral-800 hover:shadow-md transition-shadow relative">
                  <CardHeader className="flex justify-between items-start">
                    <div>
                      <h3 className="text-gray-200 font-semibold">{doc.title}</h3>
                      <p className="text-xs text-gray-400">{doc.student_name} ({doc.student_username})</p>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-300 mb-2">Type: {doc.type}</p>
                    {doc.issued_by && <p className="text-sm text-gray-300 mb-2">Issued by: {doc.issued_by}</p>}
                    {doc.issue_date && <p className="text-xs text-gray-400">Issued: {new Date(doc.issue_date).toLocaleDateString()}</p>}
                  </CardContent>
                  <div className="absolute top-2 right-2 flex gap-2">
                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => updateDocumentStatus(doc.student_username, doc.doc_id, 'verified')}>Verify</Button>
                    <Button size="sm" variant="destructive" onClick={() => updateDocumentStatus(doc.student_username, doc.doc_id, 'rejected')}>Reject</Button>

                  </div>
                  <div className="absolute top-2 right-2 flex gap-2">
                    <a
                      href={`${API_BASE_URL}/${doc.file_url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-blue-600 hover:bg-blue-700 text-white mt-32 px-2 py-1 rounded-lg inline-block text-center text-sm"
                    >
                      Download
                    </a>
                  </div>
                </Card>
              ))}

          </TabsContent>

          {/* Verified Documents */}
          <TabsContent value="verified" className="space-y-4">
            {documents
              .filter((doc) => doc.status === "verified")
              .map((doc) => (
                <Card key={doc.doc_id} className="bg-neutral-900 border border-neutral-800 hover:shadow-md transition-shadow relative">
                  <CardHeader className="flex justify-between items-start">
                    <div>
                      <h3 className="text-gray-200 font-semibold">{doc.title}</h3>
                      <p className="text-xs text-gray-400">{doc.student_name} ({doc.student_username})</p>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-300 mb-2">Type: {doc.type}</p>
                    {doc.issued_by && <p className="text-sm text-gray-300 mb-2">Issued by: {doc.issued_by}</p>}
                  </CardContent>
                  <div className="absolute top-2 right-2 flex gap-2">
                    <Button size="sm" variant="destructive" onClick={() => updateDocumentStatus(doc.student_username, doc.doc_id, 'rejected')}>Reject</Button>
                    <Button size="sm" className="bg-yellow-500 hover:bg-yellow-600 text-white" onClick={() => updateDocumentStatus(doc.student_username, doc.doc_id, 'pending')}>Unverify</Button>
                  </div>
                </Card>
              ))}
          </TabsContent>

          {/* Rejected Documents */}
          <TabsContent value="rejected" className="space-y-4">
            {documents
              .filter((doc) => doc.status === "rejected")
              .map((doc) => (
                <Card key={doc.doc_id} className="bg-neutral-900 border border-neutral-800 hover:shadow-md transition-shadow relative">
                  <CardHeader className="flex justify-between items-start">
                    <div>
                      <h3 className="text-gray-200 font-semibold">{doc.title}</h3>
                      <p className="text-xs text-gray-400">{doc.student_name} ({doc.student_username})</p>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-300 mb-2">Type: {doc.type}</p>
                    {doc.issued_by && <p className="text-sm text-gray-300 mb-2">Issued by: {doc.issued_by}</p>}
                  </CardContent>
                  <div className="absolute top-2 right-2 flex gap-2">
                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => updateDocumentStatus(doc.student_username, doc.doc_id, 'verified')}>Verify</Button>
                    <Button size="sm" className="bg-yellow-500 hover:bg-yellow-600 text-white" onClick={() => updateDocumentStatus(doc.student_username, doc.doc_id, 'pending')}>Unreject</Button>
                  </div>
                </Card>
              ))}
          </TabsContent>
        </Tabs>

      </div>
    </div>
  )
}