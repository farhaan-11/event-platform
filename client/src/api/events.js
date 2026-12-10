// Calls to /api/events (SPEC §3 Events). Pages call these instead of using apiClient directly,
// so every event URL is written in one place.

import { apiClient } from "./client.js";

// All events of the logged-in organization, as short summaries.
export async function getEvents() {
  const response = await apiClient.get("/events");
  return response.data.data;
}

// One full event of this organization (used by the setup screen).
export async function getEvent(eventId) {
  const response = await apiClient.get(`/events/${eventId}`);
  return response.data.data.event;
}

// Creates a draft event from the Step 1 details and returns it.
export async function createEvent(details) {
  const response = await apiClient.post("/events", details);
  return response.data.data.event;
}

// Saves changed Step 1 details and returns the updated event.
export async function updateEvent(eventId, details) {
  const response = await apiClient.patch(`/events/${eventId}`, details);
  return response.data.data.event;
}

// Saves the whole landing page (Step 2) and returns the saved page.
export async function updateLandingPage(eventId, landingPage) {
  const response = await apiClient.put(`/events/${eventId}/landing-page`, landingPage);
  return response.data.data.landingPage;
}

// Saves the whole list of form fields (Step 3) and returns the saved list.
export async function updateFormFields(eventId, formFields) {
  const response = await apiClient.put(`/events/${eventId}/form`, { formFields });
  return response.data.data.formFields;
}

// Saves tickets, the event limit and registration dates (Step 4). Returns the whole event.
export async function updateTickets(eventId, ticketData) {
  const response = await apiClient.put(`/events/${eventId}/tickets`, ticketData);
  return response.data.data.event;
}

// draft → published. A 400 lists every failed publish check in error.fields.
export async function publishEvent(eventId) {
  const response = await apiClient.post(`/events/${eventId}/publish`);
  return response.data.data.event;
}

// published → draft. Returns the updated event.
export async function unpublishEvent(eventId) {
  const response = await apiClient.post(`/events/${eventId}/unpublish`);
  return response.data.data.event;
}

// Stops new registrations of a published event. Returns the updated event.
export async function closeRegistrations(eventId) {
  const response = await apiClient.post(`/events/${eventId}/close-registrations`);
  return response.data.data.event;
}

export async function reopenRegistrations(eventId) {
  const response = await apiClient.post(`/events/${eventId}/reopen-registrations`);
  return response.data.data.event;
}

// draft or published → cancelled. This cannot be undone (A4).
export async function cancelEvent(eventId) {
  const response = await apiClient.post(`/events/${eventId}/cancel`);
  return response.data.data.event;
}

// The event in the public page shape ({ event, registration }), also for drafts. Owner only.
export async function getEventPreview(eventId) {
  const response = await apiClient.get(`/events/${eventId}/preview`);
  return response.data.data;
}

export async function deleteEvent(eventId) {
  await apiClient.delete(`/events/${eventId}`);
}
