// URLs under /api/events/:id/registrations (SPEC §3 Registrations).
// event.routes.js mounts this file after requireAuth, so every route here needs a login.

import { Router } from "express";
import { registrationListQuerySchema } from "@app/shared";
import { validateQuery } from "../middlewares/validate.js";
import { listRegistrations, getRegistration } from "../controllers/registration.controller.js";

// mergeParams lets us read :id (the event id) from the parent URL.
const router = Router({ mergeParams: true });

router.get("/", validateQuery(registrationListQuerySchema), listRegistrations);
// C8.3 adds GET /export.csv here, BEFORE /:regId, or "export.csv" would be read as a regId.
router.get("/:regId", getRegistration);

export default router;
