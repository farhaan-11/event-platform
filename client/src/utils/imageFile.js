import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES, MAX_IMAGE_SIZE_MB } from "@app/shared";

// Quick check in the browser before uploading. The server checks again.
// Returns an error message, or "" if the file is fine.
export function getImageFileError(file) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Only JPG, PNG or WEBP images are allowed";
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return `Image must be ${MAX_IMAGE_SIZE_MB} MB or smaller`;
  }

  return "";
}
