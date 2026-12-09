// Rate limits per IP (SPEC §0). The public register limiter joins this file in C7.

import { rateLimit } from "express-rate-limit";
import { sendError } from "../utils/response.js";

function sendTooManyRequests(req, res) {
  sendError(res, 429, "Too many attempts. Please try again in 15 minutes.");
}

// We allow 10 signup/login tries per IP in 15 minutes, to slow down password guessing.
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: sendTooManyRequests,
});
