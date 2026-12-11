
import { apiClient } from "./client.js";

export async function getPublicEvent(slug) {
  const response = await apiClient.get(`/public/events/${slug}`);
  return response.data.data;
}

export async function getConfirmation(slug, code) {
  const response = await apiClient.get(`/public/events/${slug}/registrations/${code}`);
  return response.data.data;
}

export async function registerForEvent(slug, ticketCategoryId, answers) {
  const response = await apiClient.post(`/public/events/${slug}/register`, {
    ticketCategoryId,
    answers,
  });
  return response.data.data.registrationCode;
}
