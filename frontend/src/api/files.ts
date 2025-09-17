import { getAccessToken, API_BASE_URL } from "./client";

export async function uploadProfilePicture(username: string, file: File) {
  const formData = new FormData();
  formData.append("username", username);
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/file/upload-profile`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getAccessToken() || ""}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.detail || "Failed to upload profile picture");
  }

  return res.json();
}