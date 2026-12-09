// Controllers only handle req/res. The real work is in services/upload.service.js.

import { sendSuccess } from "../utils/response.js";
import { AppError } from "../utils/AppError.js";
import { uploadImage } from "../services/upload.service.js";

export async function uploadImageHandler(req, res) {
  // multer puts the file here. No file means the form had no "image" field.
  if (!req.file) {
    throw new AppError(400, "Please choose an image", { image: "Please choose an image" });
  }

  const url = await uploadImage(req.file);
  sendSuccess(res, { url }, 201);
}
