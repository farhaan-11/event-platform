
import multer from "multer";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from "@app/shared";
import { AppError } from "../utils/AppError.js";
import { WRONG_IMAGE_TYPE_MESSAGE } from "../utils/imageType.js";

// browser type can be faked, bytes are checked again later
function checkImageType(req, file, callback) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    const fields = { [file.fieldname]: WRONG_IMAGE_TYPE_MESSAGE };
    callback(new AppError(400, WRONG_IMAGE_TYPE_MESSAGE, fields));
    return;
  }
  callback(null, true);
}

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES, files: 1 },
  fileFilter: checkImageType,
});

export function uploadSingleImage(fieldName) {
  return imageUpload.single(fieldName);
}
