// Rate limits per IP (SPEC §0).

import { rateLimit } from "express-rate-limit";
import { sendError } from "../utils/response.js";

function sendTooManyRequests(req, res) {
  sendError(res, 429, "Too many attempts. Please try again in 15 minutes.");
}

// We allow 10 failed signup/login tries per IP in 15 minutes, to slow down password guessing.
// Successful requests are not counted, so many real users behind one network are not blocked.
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: sendTooManyRequests,
});

// We allow 20 public register requests per IP in 15 minutes. Every try counts,
// failed ones included, so a script cannot send 1000s of /register calls to
// probe which emails are already registered or which tickets are nearly full.
export const registerRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: sendTooManyRequests,
});
