// src/api/auth.ts
import { apiFetch, setTokens, clearTokens } from "./client";

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  password: string;
  role: "student" | "faculty" | "company" | "developer";
  name: string;
  email: string;
  phone: string;             
  institution?: string;
  department?: string;
  company_name?: string;
  designation?: string;
  bio?: string;             
  profile_picture?: string; 
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export async function login(payload: LoginPayload) {
  const data: TokenResponse = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setTokens(data.access_token, data.refresh_token);
  return data;
}

export async function register(payload: RegisterPayload) {
  return apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logout() {
  await apiFetch("/auth/logout", { method: "POST" });
  clearTokens();
}

export async function getCurrentUser() {
  return apiFetch("/auth/me", { method: "GET" }); // ✅ matches new backend route
}


