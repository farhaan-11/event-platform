// Calls for the Manage page (SPEC §3 GET /events/:id/stats and /events/:id/registrations).

import { apiClient } from "./client.js";

// Total, seats left and per-ticket numbers of one event.
export async function getEventStats(eventId) {
  const response = await apiClient.get(`/events/${eventId}/stats`);
  return response.data.data;
}

// We send only the filters that have a value, so the URL stays short and clean.
function buildListParams(filters, page) {
  const params = { page: page };

  if (filters.search) {
    params.search = filters.search;
  }
  if (filters.ticketCategoryId) {
    params.ticketCategoryId = filters.ticketCategoryId;
  }
  if (filters.from) {
    params.from = filters.from;
  }
  if (filters.to) {
    params.to = filters.to;
  }

  return params;
}

// One page of participants → { items, page, limit, total }.
export async function getRegistrations(eventId, filters, page) {
  const response = await apiClient.get(`/events/${eventId}/registrations`, {
    params: buildListParams(filters, page),
  });
  return response.data.data;
}

// One participant with all their answers.
export async function getRegistration(eventId, registrationId) {
  const response = await apiClient.get(`/events/${eventId}/registrations/${registrationId}`);
  return response.data.data.registration;
}
