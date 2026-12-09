// Calls to /api/public/events (SPEC §3 Public). No login needed for these.

import { apiClient } from "./client.js";

// The public page data: { event, registration: { open, reason } }.
// A draft or unknown slug gives a 404 error.
export async function getPublicEvent(slug) {
  const response = await apiClient.get(`/public/events/${slug}`);
  return response.data.data;
}

// Sends one registration. Returns the registration code, e.g. "REG-7KQ2MXPA".
// answers = { [fieldId]: value }.
export async function registerForEvent(slug, ticketCategoryId, answers) {
  const response = await apiClient.post(`/public/events/${slug}/register`, {
    ticketCategoryId,
    answers,
  });
  return response.data.data.registrationCode;
}
