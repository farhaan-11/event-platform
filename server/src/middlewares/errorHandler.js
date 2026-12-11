import mongoose from "mongoose";
import multer from "multer";
import { MAX_IMAGE_SIZE_MB } from "@app/shared";
import { AppError } from "../utils/AppError.js";
import { sendError } from "../utils/response.js";

function getUploadErrorMessage(error) {
  if (error.code === "LIMIT_FILE_SIZE") {
    return `Image must be ${MAX_IMAGE_SIZE_MB} MB or smaller`;
  }
  if (error.code === "LIMIT_UNEXPECTED_FILE") {
    return "Please send only one image in the right field";
  }
  return "Could not read the uploaded file";
}

export function notFoundHandler(req, res) {
  sendError(res, 404, "Route not found");
}

export function errorHandler(error, req, res, next) {
  if (error instanceof AppError) {
    sendError(res, error.statusCode, error.message, error.fields);
    return;
  }

  if (error instanceof multer.MulterError) {
    const message = getUploadErrorMessage(error);
    let fields;
    if (error.field) {
      fields = { [error.field]: message };
    }
    sendError(res, 400, message, fields);
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const fields = {};
    for (const [fieldName, fieldError] of Object.entries(error.errors)) {
      fields[fieldName] = fieldError.message;
    }
    sendError(res, 400, "Please fix the highlighted fields", fields);
    return;
  }

  if (error.expose === true && error.status < 500) {
    sendError(res, error.status, error.message);
    return;
  }

  // unknown error: log it, never send details
  console.error(error);
  sendError(res, 500, "Something went wrong");
}
