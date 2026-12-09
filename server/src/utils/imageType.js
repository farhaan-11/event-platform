// Finds the real type of an image from its first bytes ("magic bytes").
// The file name and the browser's type can be faked (a PDF renamed to .png),
// but the first bytes of the file cannot.

export const WRONG_IMAGE_TYPE_MESSAGE = "Only JPG, PNG or WEBP images are allowed";

const JPEG_START = [0xff, 0xd8, 0xff];
const PNG_START = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const RIFF_TEXT = [0x52, 0x49, 0x46, 0x46]; // "RIFF" at byte 0
const WEBP_TEXT = [0x57, 0x45, 0x42, 0x50]; // "WEBP" at byte 8

// True if the buffer has these bytes starting at this position.
function hasBytesAt(buffer, bytes, startIndex) {
  if (buffer.length < startIndex + bytes.length) {
    return false;
  }

  for (let index = 0; index < bytes.length; index++) {
    if (buffer[startIndex + index] !== bytes[index]) {
      return false;
    }
  }

  return true;
}

// Returns { extension, contentType }, or null if it is not a JPG, PNG or WEBP.
export function detectImageType(buffer) {
  if (hasBytesAt(buffer, JPEG_START, 0)) {
    return { extension: "jpg", contentType: "image/jpeg" };
  }

  if (hasBytesAt(buffer, PNG_START, 0)) {
    return { extension: "png", contentType: "image/png" };
  }

  if (hasBytesAt(buffer, RIFF_TEXT, 0) && hasBytesAt(buffer, WEBP_TEXT, 8)) {
    return { extension: "webp", contentType: "image/webp" };
  }

  return null;
}
