
import { sendSuccess } from "../utils/response.js";
import { AppError } from "../utils/AppError.js";
import { uploadImage } from "../services/upload.service.js";

export async function uploadImageHandler(req, res) {
  if (!req.file) {
    throw new AppError(400, "Please choose an image", { image: "Please choose an image" });
  }

  const url = await uploadImage(req.file);
  sendSuccess(res, { url }, 201);
}
