
import { apiClient } from "./client.js";

export async function getEvents() {
  const response = await apiClient.get("/events");
  return response.data.data;
}

export async function getEvent(eventId) {
  const response = await apiClient.get(`/events/${eventId}`);
  return response.data.data.event;
}

export async function createEvent(details) {
  const response = await apiClient.post("/events", details);
  return response.data.data.event;
}

export async function updateEvent(eventId, details) {
  const response = await apiClient.patch(`/events/${eventId}`, details);
  return response.data.data.event;
}

export async function updateLandingPage(eventId, landingPage) {
  const response = await apiClient.put(`/events/${eventId}/landing-page`, landingPage);
  return response.data.data.landingPage;
}

export async function updateFormFields(eventId, formFields) {
  const response = await apiClient.put(`/events/${eventId}/form`, { formFields });
  return response.data.data.formFields;
}

export async function updateTickets(eventId, ticketData) {
  const response = await apiClient.put(`/events/${eventId}/tickets`, ticketData);
  return response.data.data.event;
}

export async function publishEvent(eventId) {
  const response = await apiClient.post(`/events/${eventId}/publish`);
  return response.data.data.event;
}

export async function unpublishEvent(eventId) {
  const response = await apiClient.post(`/events/${eventId}/unpublish`);
  return response.data.data.event;
}

export async function closeRegistrations(eventId) {
  const response = await apiClient.post(`/events/${eventId}/close-registrations`);
  return response.data.data.event;
}

export async function reopenRegistrations(eventId) {
  const response = await apiClient.post(`/events/${eventId}/reopen-registrations`);
  return response.data.data.event;
}

export async function cancelEvent(eventId) {
  const response = await apiClient.post(`/events/${eventId}/cancel`);
  return response.data.data.event;
}

export async function getEventPreview(eventId) {
  const response = await apiClient.get(`/events/${eventId}/preview`);
  return response.data.data;
}

export async function deleteEvent(eventId) {
  await apiClient.delete(`/events/${eventId}`);
}
