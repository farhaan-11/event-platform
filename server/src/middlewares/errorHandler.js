import { AppError } from "../utils/AppError.js";
import { sendError } from "../utils/response.js";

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
