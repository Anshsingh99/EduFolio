import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AuthAPI } from "@/api";
import { API_BASE_URL } from "@/api/client";
import { ModeToggle } from "./Mode-toggle";

function Header() {
  const [user, setUser] = useState<any>(null);
  const [profilePicUrl, setProfilePicUrl] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token) {
      AuthAPI.getCurrentUser()
        .then((data) => {
          setUser(data);

          let imgUrl: string | null = null;

          if (data?.profile?.profile_picture) {
            if (
              data.profile.profile_picture.startsWith("http://") ||
              data.profile.profile_picture.startsWith("https://")
            ) {
              imgUrl = data.profile.profile_picture;
            } else {
              imgUrl = `${API_BASE_URL}/uploads/profiles/${data.profile.profile_picture}`;
            }
          } else if (data?.username) {
            imgUrl = `${API_BASE_URL}/uploads/profiles/${data.username}.jpg`;
          }

          if (imgUrl) {
            const img = new Image();
            img.src = imgUrl;
            img.onload = () => setProfilePicUrl(imgUrl);
            img.onerror = () => setProfilePicUrl(null);
          }
        })
        .catch(() => setUser(null));
    }
  }, []);

  const handleLogout = async () => {
    try {
      await AuthAPI.logout();
    } finally {
      setUser(null);
      window.location.href = "/";
    }
  };

  return (
    <nav className="border-b border-gray-700 bg-white dark:bg-black sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Left Section: Logo/User */}
          <div
            className="flex items-center space-x-3 cursor-pointer"
            onClick={() => (window.location.href = "/")}
          >
            {user && (
              profilePicUrl ? (
                <img
                  src={profilePicUrl}
                  alt="Profile"
                  className="w-8 h-8 rounded-full object-cover border border-gray-600 dark:border-gray-300"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gray-700 dark:bg-gray-300 flex items-center justify-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="white"
                    className="w-5 h-5 dark:stroke-black"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.25a8.25 8.25 0 1115 0"
                    />
                  </svg>
                </div>
              )
            )}
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">
              {user ? user.profile.name : "ValidEdge"}
            </h1>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-8">
              <a
                href="/"
                className="text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white px-3 py-2 text-sm font-medium transition-colors"
              >
                Home
              </a>
              <a
                href="#features"
                className="text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white px-3 py-2 text-sm font-medium transition-colors"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                className="text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white px-3 py-2 text-sm font-medium transition-colors"
              >
                How it works
              </a>
              <a
                href="#contact"
                className="text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white px-3 py-2 text-sm font-medium transition-colors"
              >
                Contact
              </a>
            </div>
          </div>

          {/* Right Section: Auth Buttons */}
          <div className="flex items-center space-x-4">
            <ModeToggle />
            {!user ? (
              <Button
                onClick={() => (window.location.href = "/auth")}
                className="px-4 py-2 text-sm font-medium text-black bg-purple-700 dark:bg-gray-300 hover:bg-gray-600 rounded-md transition-colors"
              >
                Login
              </Button>
            ) : (
              <Button
                variant="ghost"
                className="text-sm text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white"
                onClick={handleLogout}
              >
                Logout
              </Button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Header;
