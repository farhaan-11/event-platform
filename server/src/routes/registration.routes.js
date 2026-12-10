// URLs under /api/events/:id/registrations (SPEC §3 Registrations).
// event.routes.js mounts this file after requireAuth, so every route here needs a login.

import { Router } from "express";
import { registrationListQuerySchema } from "@app/shared";
import { validateQuery } from "../middlewares/validate.js";
import {
  listRegistrations,
  getRegistration,
  exportRegistrations,
  exportRegistrationsExcel,
} from "../controllers/registration.controller.js";

// mergeParams lets us read :id (the event id) from the parent URL.
const router = Router({ mergeParams: true });

router.get("/", validateQuery(registrationListQuerySchema), listRegistrations);
// /export.csv must stay BEFORE /:regId, or "export.csv" would be read as a regId.
// It takes the same filters as the list; page and limit are simply not used.
router.get("/export.csv", validateQuery(registrationListQuerySchema), exportRegistrations);
router.get("/export.xlsx", validateQuery(registrationListQuerySchema), exportRegistrationsExcel);
router.get("/:regId", getRegistration);

export default router;
