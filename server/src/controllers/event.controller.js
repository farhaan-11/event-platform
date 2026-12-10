// Controllers only handle req/res. The real work is in services/event.service.js.
// requireAuth has set req.organization, and validateBody has cleaned req.body.

import { sendSuccess } from "../utils/response.js";
import * as eventService from "../services/event.service.js";

export async function listEvents(req, res) {
  const events = await eventService.listEvents(req.organization._id);
  sendSuccess(res, events);
}

export async function createEvent(req, res) {
  const event = await eventService.createEvent(req.organization._id, req.body);
  sendSuccess(res, { event }, 201);
}

export async function getEvent(req, res) {
  const event = await eventService.getOwnedEvent(req.params.id, req.organization._id);
  sendSuccess(res, { event });
}

export async function updateEvent(req, res) {
  const event = await eventService.updateEvent(req.params.id, req.organization._id, req.body);
  sendSuccess(res, { event });
}

export async function updateLandingPage(req, res) {
  const landingPage = await eventService.updateLandingPage(
    req.params.id,
    req.organization._id,
    req.body
  );
  sendSuccess(res, { landingPage });
}

export async function updateFormFields(req, res) {
  const formFields = await eventService.updateFormFields(
    req.params.id,
    req.organization._id,
    req.body.formFields
  );
  sendSuccess(res, { formFields });
}

export async function updateTickets(req, res) {
  const event = await eventService.updateTickets(req.params.id, req.organization._id, req.body);
  sendSuccess(res, { event });
}

export async function publishEvent(req, res) {
  const event = await eventService.publishEvent(req.params.id, req.organization._id);
  sendSuccess(res, { event });
}

export async function unpublishEvent(req, res) {
  const event = await eventService.unpublishEvent(req.params.id, req.organization._id);
  sendSuccess(res, { event });
}

export async function closeRegistrations(req, res) {
  const event = await eventService.closeRegistrations(req.params.id, req.organization._id);
  sendSuccess(res, { event });
}

export async function reopenRegistrations(req, res) {
  const event = await eventService.reopenRegistrations(req.params.id, req.organization._id);
  sendSuccess(res, { event });
}

export async function cancelEvent(req, res) {
  const event = await eventService.cancelEvent(req.params.id, req.organization._id);
  sendSuccess(res, { event });
}

export async function deleteEvent(req, res) {
  await eventService.deleteEvent(req.params.id, req.organization._id);
  sendSuccess(res, { message: "Event deleted" });
}

export async function getEventPreview(req, res) {
  const preview = await eventService.getEventPreview(req.params.id, req.organization._id);
  sendSuccess(res, preview);
}

export async function getEventStats(req, res) {
  const stats = await eventService.getEventStats(req.params.id, req.organization._id);
  sendSuccess(res, stats);
}
