
import { rateLimit } from "express-rate-limit";
import { sendError } from "../utils/response.js";

function sendTooManyRequests(req, res) {
  sendError(res, 429, "Too many attempts. Please try again in 15 minutes.");
}

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: sendTooManyRequests,
});

export const registerRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: sendTooManyRequests,
});
