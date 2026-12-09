// Calls to /api/public/events (SPEC §3 Public). No login needed for these.

import { apiClient } from "./client.js";

// The public page data: { event, registration: { open, reason } }.
// A draft or unknown slug gives a 404 error.
export async function getPublicEvent(slug) {
  const response = await apiClient.get(`/public/events/${slug}`);
  return response.data.data;
}
