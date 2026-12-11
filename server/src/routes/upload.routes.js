
import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth.js";
import { uploadSingleImage } from "../middlewares/upload.js";
import { uploadImageHandler } from "../controllers/upload.controller.js";

const router = Router();

router.post("/image", requireAuth, uploadSingleImage("image"), uploadImageHandler);

export default router;
