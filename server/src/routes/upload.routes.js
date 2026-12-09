// URLs under /api/uploads (SPEC §3 Uploads). Used later by the event and landing page builders.

import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth.js";
import { uploadSingleImage } from "../middlewares/upload.js";
import { uploadImageHandler } from "../controllers/upload.controller.js";

const router = Router();

// requireAuth runs first, so a stranger's file is never even read.
router.post("/image", requireAuth, uploadSingleImage("image"), uploadImageHandler);

export default router;
