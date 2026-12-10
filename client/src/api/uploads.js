import { apiClient } from "./client.js";

// Sends one image to POST /api/uploads/image and returns its S3 URL.
// The server checks the file's real type and size again (D24).
export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("image", file);

  const response = await apiClient.post("/uploads/image", formData);
  return response.data.data.url;
}
