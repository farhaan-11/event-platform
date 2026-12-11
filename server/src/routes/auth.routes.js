
import { Router } from "express";
import { signupSchema, loginSchema } from "@app/shared";
import { validateBody } from "../middlewares/validate.js";
import { authRateLimit } from "../middlewares/rateLimiters.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import { uploadSingleImage } from "../middlewares/upload.js";
import { signup, login, logout, me } from "../controllers/auth.controller.js";

const router = Router();

router.post(
  "/signup",
  authRateLimit,
  uploadSingleImage("logo"),
  validateBody(signupSchema),
  signup
);
router.post("/login", authRateLimit, validateBody(loginSchema), login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

export default router;
