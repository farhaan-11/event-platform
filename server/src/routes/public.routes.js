// URLs under /api/public/events (SPEC §3 Public). No requireAuth here on purpose:
// visitors open the event page without an account.

import { Router } from "express";
import { getPublicEvent } from "../controllers/public.controller.js";

const router = Router();

router.get("/:slug", getPublicEvent);

export default router;
