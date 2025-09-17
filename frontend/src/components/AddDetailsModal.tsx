import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { API_BASE_URL } from "@/api/client"

interface AddDetailsModalProps {
    open: boolean
    onClose: () => void
    token: string | null
    refreshData: () => void
    userData: () => Promise<any>
}

export default function AddDetailsModal({ open, onClose, token, refreshData, userData }: AddDetailsModalProps) {
    const [tab, setTab] = useState<"skills" | "projects" | "experiences">("skills")

    // Shared state
    const [name, setName] = useState("")
    const [level, setLevel] = useState("")
    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")
    const [link, setLink] = useState("")
    const [role, setRole] = useState("")
    const [company, setCompany] = useState("")
    const [startDate, setStartDate] = useState("")
    const [endDate, setEndDate] = useState("")

    const handleSubmit = async () => {
        if (!token) {
            console.error("No token available")
            return
        }

        let user = await userData()
        let username = user.username

        let endpoint = ""
        let body: any = {}

        if (tab === "skills") {
            endpoint = "/data/studentrecords/skills/add"
            body = { username, name, level }
        } else if (tab === "projects") {
            endpoint = "/data/studentrecords/projects/add"
            body = { username, title, description, link }
        } else if (tab === "experiences") {
            endpoint = "/data/studentrecords/experiences/add"
            body = { username, role, company, start_date: startDate, end_date: endDate, description }
        }

        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(body),
        })

        if (res.ok) {
            refreshData()
            onClose()
            resetForm()

            window.location.reload(); 
        } else {
            const err = await res.json().catch(() => ({}))
            console.error("Failed to add detail", err)
        }
    }

    const resetForm = () => {
        setName("")
        setLevel("")
        setTitle("")
        setDescription("")
        setLink("")
        setRole("")
        setCompany("")
        setStartDate("")
        setEndDate("")
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-lg bg-neutral-900 text-white">
                <DialogHeader>
                    <DialogTitle>Add Details</DialogTitle>
                </DialogHeader>

                <div className="flex gap-2 mb-4">
                    <button
                        className={`px-4 py-2 rounded-md font-medium transition-colors duration-200 ${tab === "skills" ? "bg-white text-black" : "bg-gray-700 text-gray-300"
                            }`}
                        onClick={() => setTab("skills")}
                    >
                        Skill
                    </button>

                    <button
                        className={`px-4 py-2 rounded-md font-medium transition-colors duration-200 ${tab === "projects" ? "bg-white text-black" : "bg-gray-700 text-gray-300"
                            }`}
                        onClick={() => setTab("projects")}
                    >
                        Project
                    </button>

                    <button
                        className={`px-4 py-2 rounded-md font-medium transition-colors duration-200 ${tab === "experiences" ? "bg-white text-black" : "bg-gray-700 text-gray-300"
                            }`}
                        onClick={() => setTab("experiences")}
                    >
                        Experience
                    </button>
                </div>


                {tab === "skills" && (
                    <div className="space-y-2">
                        <Input placeholder="Skill Name" value={name} onChange={e => setName(e.target.value)} />
                        <select
                            value={level}
                            onChange={(e) => setLevel(e.target.value)}
                            className="max-w-lg bg-neutral-900 text-white px-3 py-2 rounded border border-neutral-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="None">Select Level</option>
                            <option value="Beginner">Beginner</option>
                            <option value="Intermediate">Intermediate</option>
                            <option value="Expert">Expert</option>
                        </select>

                    </div>
                )}

                {tab === "projects" && (
                    <div className="space-y-2">
                        <Input placeholder="Project Title" value={title} onChange={e => setTitle(e.target.value)} />
                        <Textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} />
                        <Input placeholder="Project Link (optional)" value={link} onChange={e => setLink(e.target.value)} />
                    </div>
                )}

                {tab === "experiences" && (
                    <div className="space-y-2">
                        <Input placeholder="Role" value={role} onChange={e => setRole(e.target.value)} />
                        <Input placeholder="Company" value={company} onChange={e => setCompany(e.target.value)} />
                        <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                        <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                        <Textarea placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} />
                    </div>
                )}

                <div className="mt-4 flex justify-end">
                    <button
                        onClick={handleSubmit}
                        className="px-4 py-2 bg-white text-black rounded-md font-medium transition-colors duration-200 hover:bg-gray-100"
                    >
                        Save
                    </button>
                </div>

            </DialogContent>
        </Dialog>
    )
}
