import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { AuthAPI } from "@/api";

export default function LandingPage() {
  const Navigator = useNavigate();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token) {
      AuthAPI.getCurrentUser()
        .then((data) => {
          setUser(data);
        })
        .catch(() => setUser(null));
    }
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-black text-gray-900 dark:text-gray-100">
      {/* <Header /> */}

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6 text-balance">
              Centralized Student Activity & Achievement Record
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-3xl mx-auto text-balance">
              A trusted way to record, verify and showcase achievements.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <button
                  onClick={() => Navigator(`/${user.role}/dashboard`)}
                  className="px-8 py-3 text-lg font-medium text-black bg-purple-700 hover:bg-purple-900 dark:text-white dark:bg-purple-700 dark:hover:bg-purple-900 rounded-md transition-colors"
                >
                  Go to Dashboard
                </button>
              ) : (
                <button
                  onClick={() => Navigator("/auth")}
                  className="px-8 py-3 text-lg font-medium text-black bg-purple-700 hover:bg-purple-700 dark:text-white dark:bg-gray-800 dark:hover:bg-gray-700 rounded-md transition-colors"
                >
                  Login
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Decorations */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-gray-200/30 dark:bg-gray-800/30 rounded-full blur-3xl opacity-20 -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-gray-200/30 dark:bg-gray-800/30 rounded-full blur-3xl opacity-20 translate-y-1/2 -translate-x-1/2"></div>
      </section>

      {/* Why this platform section */}
      <section id="features" className="py-24 bg-gray-100 dark:bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why this platform?</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Students Card */}
            <Card className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-center hover:shadow-lg hover:shadow-gray-900/20 transition-shadow">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-to-br from-gray-700 to-gray-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                    />
                  </svg>
                </div>
                <CardTitle>Students</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Showcase your achievements, activities, and skills in a verified digital portfolio that employers trust.
                </CardDescription>
              </CardContent>
            </Card>

            {/* Colleges Card */}
            <Card className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-center hover:shadow-lg hover:shadow-gray-900/20 transition-shadow">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-to-br from-gray-700 to-gray-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                    />
                  </svg>
                </div>
                <CardTitle>Colleges</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Streamline student record management and provide verified credentials that enhance your institution's reputation.
                </CardDescription>
              </CardContent>
            </Card>

            {/* Employers Card */}
            <Card className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-center hover:shadow-lg hover:shadow-gray-900/20 transition-shadow">
              <CardHeader>
                <div className="w-16 h-16 bg-gradient-to-br from-gray-700 to-gray-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V6a2 2 0 012 2v6a2 2 0 01-2 2H8a2 2 0 01-2-2V8a2 2 0 012-2V6"
                    />
                  </svg>
                </div>
                <CardTitle>Employers</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Access verified student profiles and make informed hiring decisions with authentic achievement records.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How it works section */}
      <section id="how-it-works" className="py-24 bg-white dark:bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">How it works</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="text-center">
              <div className="relative mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-700 to-gray-500 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-2xl font-bold text-white">1</span>
                </div>
                <div className="absolute top-10 left-1/2 transform -translate-x-1/2 w-px h-16 bg-gray-700/40 hidden md:block"></div>
              </div>
              <h3 className="text-xl font-semibold mb-4">Upload</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Students upload their achievements, certificates, and activity records to their profile.
              </p>
            </div>

            {/* Step 2 */}
            <div className="text-center">
              <div className="relative mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-700 to-gray-500 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-2xl font-bold text-white">2</span>
                </div>
                <div className="absolute top-10 left-1/2 transform -translate-x-1/2 w-px h-16 bg-gray-700/40 hidden md:block"></div>
              </div>
              <h3 className="text-xl font-semibold mb-4">Verify</h3>
              <p className="text-gray-600 dark:text-gray-300">
                College administrators review and verify the authenticity of submitted records and achievements.
              </p>
            </div>

            {/* Step 3 */}
            <div className="text-center">
              <div className="relative mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-700 to-gray-500 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-2xl font-bold text-white">3</span>
                </div>
              </div>
              <h3 className="text-xl font-semibold mb-4">Share</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Verified profiles can be shared with employers, showcasing authentic achievements and skills.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* <Footer /> */}
    </div>
  );
}
