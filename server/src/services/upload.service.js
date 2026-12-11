
import { randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Client } from "../config/s3.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { detectImageType, WRONG_IMAGE_TYPE_MESSAGE } from "../utils/imageType.js";

const UPLOAD_FOLDER = "event-platform";

export async function uploadImage(file) {
  // check the real file bytes, not the name or browser type
  const imageType = detectImageType(file.buffer);
  if (!imageType) {
    const fields = { [file.fieldname]: WRONG_IMAGE_TYPE_MESSAGE };
    throw new AppError(400, WRONG_IMAGE_TYPE_MESSAGE, fields);
  }

  // random file name, never the user's
  const key = `${UPLOAD_FOLDER}/${randomUUID()}.${imageType.extension}`;

  const command = new PutObjectCommand({
    Bucket: env.awsS3Bucket,
    Key: key,
    Body: file.buffer,
    ContentType: imageType.contentType,
    CacheControl: "public, max-age=31536000, immutable",
  });

  try {
    await s3Client.send(command);
  } catch (error) {
    console.error("S3 upload failed:", error);
    throw new AppError(500, "Could not upload the image. Please try again.");
  }

  return `https://${env.awsS3Bucket}.s3.${env.awsRegion}.amazonaws.com/${key}`;
}
