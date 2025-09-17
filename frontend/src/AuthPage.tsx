"use client";

import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, ArrowRight, Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import * as AuthAPI from "@/api";

type Role = "student" | "faculty" | "company" | "developer";

interface UserProfile {
  id?: string;
  username?: string;
  role?: Role;
  profile?: any;
}

export default function AuthPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [registrationStep, setRegistrationStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    username: "",
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "" as "" | Role,
    institution: "",
    department: "",
    company_name: "",
    designation: "",
    bio: "",
    profile_picture: "",
  });

  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [createdUserPreview, setCreatedUserPreview] =
    useState<UserProfile | null>(null);

  const updateField = (k: string, v: string) =>
    setFormData((p) => ({ ...p, [k]: v }));

  const isStep1Valid =
    !!formData.username &&
    !!formData.name &&
    !!formData.email &&
    !!formData.phone &&
    !!formData.password &&
    !!formData.role;

  const isStep2Valid =
    formData.role === "company"
      ? !!formData.company_name && !!formData.designation
      : formData.role === "developer"
      ? true
      : !!formData.institution && !!formData.department;

  const isStep3Valid =
    !!formData.bio && (!!formData.profile_picture || !!profileFile);

  const buildRegisterPayload = () => {
    const payload: any = {
      username: formData.username,
      password: formData.password,
      role: formData.role,
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      bio: formData.bio || "",
      profile_picture: formData.profile_picture || null,
    };

    if (formData.role === "company") {
      payload.company_name = formData.company_name;
      payload.designation = formData.designation;
    } else if (formData.role === "student" || formData.role === "faculty") {
      payload.institution = formData.institution;
      payload.department = formData.department;
    }

    return payload;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!formData.username || !formData.password) {
      setErrorMsg("Please enter username and password.");
      return;
    }

    setLoading(true);
    try {
      await AuthAPI.AuthAPI.login({
        username: formData.username,
        password: formData.password,
      });

      const me = await AuthAPI.AuthAPI.getCurrentUser();
      const role: Role = (me?.role as Role) || "student";
      navigate(`/${role}/dashboard`);
      window.location.reload();
    } catch (err: any) {
      setErrorMsg(err?.message || (err?.detail ?? "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleRegistrationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isStep1Valid || !isStep2Valid || !isStep3Valid) {
      setErrorMsg("Please complete all steps before submitting.");
      return;
    }

    setLoading(true);
    try {
      const payload = buildRegisterPayload();
      const created = await AuthAPI.AuthAPI.register(payload);
      setCreatedUserPreview(created || null);

      await AuthAPI.AuthAPI.login({
        username: formData.username,
        password: formData.password,
      });

      if (profileFile) {
        try {
          await AuthAPI.FileAPI.uploadProfilePicture(
            formData.username,
            profileFile
          );
        } catch (uploadErr) {
          console.error("Upload error", uploadErr);
        }
      }

      const me = await AuthAPI.AuthAPI.getCurrentUser();
      const role: Role =
        (me?.role as Role) || (created?.role as Role) || "student";
      navigate(`/${role}/dashboard`);
      window.location.reload();
    } catch (err: any) {
      setErrorMsg(err?.message || (err?.detail ?? "Registration failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleNextStep = () => {
    setErrorMsg(null);
    if (registrationStep === 1 && isStep1Valid) {
      setRegistrationStep(2);
    } else if (registrationStep === 2 && isStep2Valid) {
      setRegistrationStep(3);
    } else {
      setErrorMsg("Please complete the required fields.");
    }
  };

  const handlePrevStep = () => {
    setErrorMsg(null);
    if (registrationStep > 1) setRegistrationStep((s) => s - 1);
  };

  const handleProfileFileChange = (f?: File | null) => {
    setProfileFile(f ?? null);
    if (f) updateField("profile_picture", "");
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl bg-white-900 border border-neutral-800 dark:bg-black shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-black dark:text-white">
            Welcome
          </CardTitle>
          <CardDescription className="text-gray-400">
            Sign in or create a new account
          </CardDescription>
        </CardHeader>
        <CardContent>
          {errorMsg && (
            <div className="bg-red-900 text-red-200 p-2 rounded mb-4 text-sm">
              {errorMsg}
            </div>
          )}

          {!createdUserPreview ? (
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as "login" | "register")}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 dark:bg-neutral-800 ">
                <TabsTrigger
                  value="login"
                  className="data-[state=active]:bg-neutral-700 data-[state=active]:text-white text-black dark:text-white"
                >
                  Login
                </TabsTrigger>
                <TabsTrigger
                  value="register"
                  className="data-[state=active]:bg-neutral-700 data-[state=active]:text-white text-black dark:text-white"
                >
                  Register
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="space-y-4 mt-4 ">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <Label htmlFor="username">Username</Label>
                    <Input
                      id="username"
                      value={formData.username}
                      onChange={(e) => updateField("username", e.target.value)}
                      placeholder="Enter username"
                      className="dark:bg-neutral-800 border-neutral-700 text-gray-100 placeholder:text-gray-500"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => updateField("password", e.target.value)}
                      placeholder="Enter password"
                      className="dark:bg-neutral-800 border-neutral-700 text-gray-100 placeholder:text-gray-500"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-purple-700 dark:bg-gray-600 hover:bg-gray-700 text-white"
                    disabled={loading}
                  >
                    {loading ? "Signing in..." : "Login"}
                  </Button>
                  <p className="text-center text-sm text-gray-400">
                    New here?{" "}
                    <button
                      type="button"
                      onClick={() => setActiveTab("register")}
                      className="text-gray-400 hover:text-gray-300"
                    >
                      Register
                    </button>
                  </p>
                </form>
              </TabsContent>

              <TabsContent value="register" className="space-y-4 mt-4">
                <div className="mb-4">
                  <Progress
                    value={(registrationStep / 3) * 100}
                    className="w-full bg-neutral-800 [&>div]:bg-gray-600"
                  />
                  <p className="text-sm text-gray-400 mt-2">
                    Step {registrationStep} of 3
                  </p>
                </div>
                <form
                  onSubmit={
                    registrationStep === 3
                      ? handleRegistrationSubmit
                      : (e) => e.preventDefault()
                  }
                >
                  {registrationStep === 1 && (
                    <div className="space-y-4">
                      <div>
                        <Label
                          htmlFor="username"
                          className="text-black dark:text-white"
                        >
                          Username
                        </Label>
                        <Input
                          id="username"
                          value={formData.username}
                          onChange={(e) =>
                            updateField("username", e.target.value)
                          }
                          placeholder="Enter username"
                          className="dark:bg-neutral-800 border-neutral-700 text-gray-100 placeholder:text-gray-500"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="name" className="">
                          Full Name
                        </Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => updateField("name", e.target.value)}
                          placeholder="Enter full name"
                          className="dark:bg-neutral-800 border-neutral-700 text-gray-100 placeholder:text-gray-500"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={formData.email}
                          onChange={(e) => updateField("email", e.target.value)}
                          placeholder="Enter email"
                          className="dark:bg-neutral-800 border-neutral-700 text-gray-100 placeholder:text-gray-500"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="phone">Phone</Label>
                        <Input
                          id="phone"
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => updateField("phone", e.target.value)}
                          placeholder="Enter phone number"
                          className="dark:bg-neutral-800 border-neutral-700 dark:text-white text-black placeholder:text-gray-500"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="password-reg">Password</Label>
                        <Input
                          id="password-reg"
                          type="password"
                          value={formData.password}
                          onChange={(e) =>
                            updateField("password", e.target.value)
                          }
                          placeholder="Create password"
                          className="dark:bg-neutral-800 text-white border-neutral-700 text-black-100 placeholder:text-black-500"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="role">Role</Label>
                        <Select
                          value={formData.role}
                          onValueChange={(v) => updateField("role", v)}
                        >
                          <SelectTrigger className="text-black dark:bg-neutral-800 border-neutral-700">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent className="text-black dark:bg-neutral-900 dark:text-white border border-neutral-700 ">
                            <SelectItem value="student">Student</SelectItem>
                            <SelectItem value="faculty">Faculty</SelectItem>
                            <SelectItem value="company">Company</SelectItem>
                            <SelectItem value="developer">Developer</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}
                  {registrationStep === 2 && (
                    <div className="space-y-4">
                      {formData.role === "company" ? (
                        <>
                          <div>
                            <Label htmlFor="company_name">Company Name</Label>
                            <Input
                              id="company_name"
                              value={formData.company_name}
                              onChange={(e) =>
                                updateField("company_name", e.target.value)
                              }
                              placeholder="Enter company name"
                              className="dark:bg-neutral-800 border-neutral-700 dark:text-white text-black placeholder:text-gray-500"
                              required
                            />
                          </div>
                          <div>
                            <Label htmlFor="designation">Designation</Label>
                            <Input
                              id="designation"
                              value={formData.designation}
                              onChange={(e) =>
                                updateField("designation", e.target.value)
                              }
                              placeholder="Enter designation"
                              className="dark:bg-neutral-800 border-neutral-700 dark:text-white text-black placeholder:text-gray-500"
                              required
                            />
                          </div>
                        </>
                      ) : formData.role === "developer" ? (
                        <p className="text-sm text-gray-400">
                          Developer accounts do not require additional info.
                        </p>
                      ) : (
                        <>
                          <div>
                            <Label htmlFor="institution">Institution</Label>
                            <Input
                              id="institution"
                              value={formData.institution}
                              onChange={(e) =>
                                updateField("institution", e.target.value)
                              }
                              placeholder="Enter institution"
                              className="dark:bg-neutral-800 border-neutral-700 dark:text-white text-black placeholder:text-gray-500"
                              required
                            />
                          </div>
                          <div>
                            <Label htmlFor="department">Department</Label>
                            <Input
                              id="department"
                              value={formData.department}
                              onChange={(e) =>
                                updateField("department", e.target.value)
                              }
                              placeholder="Enter department"
                              className="dark:bg-neutral-800 border-neutral-700 dark:text-white text-black placeholder:text-gray-500"
                              required
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  {registrationStep === 3 && (
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="profile_picture">Profile Picture</Label>
                        <div className="flex space-x-2 items-center">
                          <Input
                            id="profile_picture"
                            type="url"
                            value={formData.profile_picture}
                            onChange={(e) => {
                              updateField("profile_picture", e.target.value);
                              if (e.target.value) setProfileFile(null);
                            }}
                            placeholder="Enter image URL"
                            className="dark:bg-neutral-800 border-neutral-700 dark:text-white text-black placeholder:text-gray-500"
                          />
                          <label className="inline-flex items-center px-3 py-2 border dark:bg-neutral-800 border-neutral-700 dark:text-white text-black placeholder:text-gray-500">
                            <input
                              type="file"
                              accept=".jpg"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files && e.target.files[0];
                                handleProfileFileChange(f ?? null);
                              }}
                            />
                            <Upload className="h-4 w-4 mr-2" />
                            <span className="text-sm">Upload</span>
                          </label>
                        </div>
                        {profileFile && (
                          <p className="text-xs text-gray-400 mt-1">
                            Selected: {profileFile.name}
                          </p>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="bio">Short Bio</Label>
                        <Textarea
                          id="bio"
                          value={formData.bio}
                          onChange={(e) => updateField("bio", e.target.value)}
                          placeholder="Tell us about yourself..."
                          rows={3}
                          className="dark:bg-neutral-800 border-neutral-700 dark:text-white text-black placeholder:text-gray-500"
                        />
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between mt-6">
                    {registrationStep > 1 && (
                      <Button
                        variant="outline"
                        onClick={handlePrevStep}
                        className="border-neutral-700 text-gray-300"
                      >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Previous
                      </Button>
                    )}
                    {registrationStep < 3 ? (
                      <Button
                        type="button"
                        onClick={handleNextStep}
                        disabled={
                          registrationStep === 1 ? !isStep1Valid : !isStep2Valid
                        }
                        className="ml-auto bg-purple-700 dark:bg-gray-600 hover:bg-gray-700 text-white "
                      >
                        Next
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>
                    ) : (
                      <Button
                        type="submit"
                        className="ml-auto bg-purple-700 dark:bg-gray-600 hover:bg-gray-700 text-white"
                        disabled={loading || !isStep3Valid}
                      >
                        {loading
                          ? "Creating account..."
                          : "Complete Registration"}
                      </Button>
                    )}
                  </div>
                </form>
              </TabsContent>
            </Tabs>
          ) : (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-green-500 mb-2">
                  Registration Successful!
                </h3>
                <p className="text-sm text-gray-400 mb-4">
                  Here's your generated user profile:
                </p>
              </div>
              <div className="bg-neutral-800 p-4 rounded-lg border border-neutral-700">
                <pre className="text-xs text-gray-200 overflow-auto max-h-64">
                  {JSON.stringify(createdUserPreview, null, 2)}
                </pre>
              </div>
              <Button
                onClick={() => {
                  const role = (createdUserPreview?.role as Role) || "student";
                  navigate(`/${role}/dashboard`);
                  window.location.reload();
                }}
                className="w-full bg-gray-600 hover:bg-gray-700 text-white"
              >
                Continue to Dashboard
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
