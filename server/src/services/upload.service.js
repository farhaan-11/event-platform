// Sends an image to S3 and returns its public URL (D24).

import { randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Client } from "../config/s3.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { detectImageType, WRONG_IMAGE_TYPE_MESSAGE } from "../utils/imageType.js";

// Only this folder is public (bucket policy) and writable (IAM policy).
const UPLOAD_FOLDER = "event-platform";

// file = req.file from multer: { fieldname, buffer, mimetype, size }.
export async function uploadImage(file) {
  // We trust the file's real bytes, not its name or the browser's type.
  const imageType = detectImageType(file.buffer);
  if (!imageType) {
    const fields = { [file.fieldname]: WRONG_IMAGE_TYPE_MESSAGE };
    throw new AppError(400, WRONG_IMAGE_TYPE_MESSAGE, fields);
  }

  // A random name, never the user's file name, so no one can overwrite another file.
  const key = `${UPLOAD_FOLDER}/${randomUUID()}.${imageType.extension}`;

  const command = new PutObjectCommand({
    Bucket: env.awsS3Bucket,
    Key: key,
    Body: file.buffer,
    ContentType: imageType.contentType,
    // The name is unique and the file never changes, so browsers may cache it for a year.
    CacheControl: "public, max-age=31536000, immutable",
  });

  try {
    await s3Client.send(command);
  } catch (error) {
    // We log the AWS details for us, and send the user a simple message.
    console.error("S3 upload failed:", error);
    throw new AppError(500, "Could not upload the image. Please try again.");
  }

  return `https://${env.awsS3Bucket}.s3.${env.awsRegion}.amazonaws.com/${key}`;
}
