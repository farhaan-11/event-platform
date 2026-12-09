import multer from "multer";
import { MAX_IMAGE_SIZE_MB } from "@app/shared";
import { AppError } from "../utils/AppError.js";
import { sendError } from "../utils/response.js";

// Turns a multer error (too big, wrong field …) into a clear message.
function getUploadErrorMessage(error) {
  if (error.code === "LIMIT_FILE_SIZE") {
    return `Image must be ${MAX_IMAGE_SIZE_MB} MB or smaller`;
  }
  if (error.code === "LIMIT_UNEXPECTED_FILE") {
    return "Please send only one image in the right field";
  }
  return "Could not read the uploaded file";
}

// Runs when no /api route matched the request.
export function notFoundHandler(req, res) {
  sendError(res, 404, "Route not found");
}

// Every error in the app ends up here. Express 5 also sends errors
// from async route handlers here, so we do not need try/catch in each route.
export function errorHandler(error, req, res, next) {
  // Errors we threw on purpose: send them as they are.
  if (error instanceof AppError) {
    sendError(res, error.statusCode, error.message, error.fields);
    return;
  }

  // Upload errors from multer: always the user's mistake, so 400.
  if (error instanceof multer.MulterError) {
    const message = getUploadErrorMessage(error);
    let fields;
    if (error.field) {
      fields = { [error.field]: message };
    }
    sendError(res, 400, message, fields);
    return;
  }

  // Errors from express.json, like broken JSON or a body that is too large.
  // They are safe to show, and "expose" tells us that.
  if (error.expose === true && error.status < 500) {
    sendError(res, error.status, error.message);
    return;
  }

  // Anything else is a bug. We log the details but never send them to the client.
  console.error(error);
  sendError(res, 500, "Something went wrong");
}
