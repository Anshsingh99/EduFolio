import "./App.css"
import { Routes, Route, Navigate } from "react-router-dom"
import LandingPage from "./LandingPage"
import StudentDashboard from "./StudentDashboard"
import FacultyDashboard from "./FacultyDashboard"
import AuthPage from "./AuthPage"
import Header from "./components/Header"
import { Footer } from "./components/Footer"
import { ThemeProvider } from "./components/Theme-provide"

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <div className="flex flex-col min-h-screen">
      {/* Header at the top */}
      <Header />

      {/* Routed content in the middle, expands as needed */}
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>

      {/* Footer anchored at the bottom */}
      <Footer />
    </div>
    </ThemeProvider>
    
  )
}

export default App
