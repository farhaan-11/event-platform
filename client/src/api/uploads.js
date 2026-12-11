import { apiClient } from "./client.js";

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("image", file);

  const response = await apiClient.post("/uploads/image", formData);
  return response.data.data.url;
}
