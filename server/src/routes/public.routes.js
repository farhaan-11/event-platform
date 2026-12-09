// URLs under /api/public/events (SPEC §3 Public). No requireAuth here on purpose:
// visitors open the event page without an account.

import { Router } from "express";
import { registerSubmitSchema } from "@app/shared";
import { validateBody } from "../middlewares/validate.js";
import { registerRateLimit } from "../middlewares/rateLimiters.js";
import {
  getPublicEvent,
  registerForEvent,
  getConfirmation,
} from "../controllers/public.controller.js";

const router = Router();

router.get("/:slug", getPublicEvent);
router.post("/:slug/register", registerRateLimit, validateBody(registerSubmitSchema), registerForEvent);
router.get("/:slug/registrations/:code", getConfirmation);

export default router;
