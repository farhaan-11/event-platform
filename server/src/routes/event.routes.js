// URLs under /api/events (SPEC §3 Events). Every one needs a logged-in organization.

import { Router } from "express";
import {
  eventDetailsSchema,
  eventUpdateSchema,
  landingPageSchema,
  formFieldsSchema,
  ticketsSchema,
} from "@app/shared";
import { validateBody } from "../middlewares/validate.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import {
  listEvents,
  createEvent,
  getEvent,
  updateEvent,
  deleteEvent,
  updateLandingPage,
  updateFormFields,
  updateTickets,
  publishEvent,
  unpublishEvent,
  closeRegistrations,
  reopenRegistrations,
  cancelEvent,
  getEventStats,
  getEventPreview,
} from "../controllers/event.controller.js";
import registrationRoutes from "./registration.routes.js";

const router = Router();

// We check the login once here for every route below.
router.use(requireAuth);

router.get("/", listEvents);
router.post("/", validateBody(eventDetailsSchema), createEvent);
router.get("/:id", getEvent);
router.patch("/:id", validateBody(eventUpdateSchema), updateEvent);
router.delete("/:id", deleteEvent);
router.put("/:id/landing-page", validateBody(landingPageSchema), updateLandingPage);
router.put("/:id/form", validateBody(formFieldsSchema), updateFormFields);
router.put("/:id/tickets", validateBody(ticketsSchema), updateTickets);
// No body for these actions: the server decides everything.
router.post("/:id/publish", publishEvent);
router.post("/:id/unpublish", unpublishEvent);
router.post("/:id/close-registrations", closeRegistrations);
router.post("/:id/reopen-registrations", reopenRegistrations);
router.post("/:id/cancel", cancelEvent);
router.get("/:id/stats", getEventStats);
// The page as visitors will see it, also for drafts. Only the owner can open it.
router.get("/:id/preview", getEventPreview);
// The participant list and details live in their own file.
router.use("/:id/registrations", registrationRoutes);

export default router;
