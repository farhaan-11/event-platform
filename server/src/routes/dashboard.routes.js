// URLs under /api/dashboard (SPEC §3 Dashboard).

import { Router } from "express";
import { requireAuth } from "../middlewares/requireAuth.js";
import { getDashboard } from "../controllers/dashboard.controller.js";

const router = Router();

router.get("/", requireAuth, getDashboard);

export default router;
