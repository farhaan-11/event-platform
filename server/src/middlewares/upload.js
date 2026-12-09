// Reads one image file from a multipart form (SPEC §3 Uploads).
// Usage: router.post("/image", uploadSingleImage("image"), handler) → the file is in req.file.

import multer from "multer";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from "@app/shared";
import { AppError } from "../utils/AppError.js";
import { WRONG_IMAGE_TYPE_MESSAGE } from "../utils/imageType.js";

// A quick first check on the type the browser sends. It can be faked,
// so the upload service checks the real file bytes again.
function checkImageType(req, file, callback) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    const fields = { [file.fieldname]: WRONG_IMAGE_TYPE_MESSAGE };
    callback(new AppError(400, WRONG_IMAGE_TYPE_MESSAGE, fields));
    return;
  }
  callback(null, true);
}

// memoryStorage keeps the file in RAM (req.file.buffer), never on disk:
// Render's disk is wiped on every deploy, and we send the file straight to S3.
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES, files: 1 },
  fileFilter: checkImageType,
});

export function uploadSingleImage(fieldName) {
  return imageUpload.single(fieldName);
}
