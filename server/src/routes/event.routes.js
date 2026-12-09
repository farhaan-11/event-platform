// URLs under /api/events (SPEC §3 Events). Every one needs a logged-in organization.

import { Router } from "express";
import { eventDetailsSchema, eventUpdateSchema } from "@app/shared";
import { validateBody } from "../middlewares/validate.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import {
  listEvents,
  createEvent,
  getEvent,
  updateEvent,
  deleteEvent,
} from "../controllers/event.controller.js";

const router = Router();

// We check the login once here for every route below.
router.use(requireAuth);

router.get("/", listEvents);
router.post("/", validateBody(eventDetailsSchema), createEvent);
router.get("/:id", getEvent);
router.patch("/:id", validateBody(eventUpdateSchema), updateEvent);
router.delete("/:id", deleteEvent);

export default router;
