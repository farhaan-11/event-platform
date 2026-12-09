// Calls to /api/events (SPEC §3 Events). Pages call these instead of using apiClient directly,
// so every event URL is written in one place.

import { apiClient } from "./client.js";

// All events of the logged-in organization, as short summaries.
export async function getEvents() {
  const response = await apiClient.get("/events");
  return response.data.data;
}
