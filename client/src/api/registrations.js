
import { apiClient } from "./client.js";

export async function getEventStats(eventId) {
  const response = await apiClient.get(`/events/${eventId}/stats`);
  return response.data.data;
}

function buildFilterParams(filters) {
  const params = {};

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

export async function getRegistrations(eventId, filters, page) {
  const response = await apiClient.get(`/events/${eventId}/registrations`, {
    params: { ...buildFilterParams(filters), page: page },
  });
  return response.data.data;
}

export async function getRegistration(eventId, registrationId) {
  const response = await apiClient.get(`/events/${eventId}/registrations/${registrationId}`);
  return response.data.data.registration;
}

// a blob error is turned back into JSON
async function readBlobError(error) {
  const data = error.response?.data;
  if (!(data instanceof Blob)) {
    return;
  }
  try {
    error.response.data = JSON.parse(await data.text());
  } catch {
  }
}

// download with axios, so the cookie is sent and errors show
async function downloadRegistrationsFile(eventId, filters, fileName, exportPath) {
  let response;
  try {
    response = await apiClient.get(`/events/${eventId}/registrations/${exportPath}`, {
      params: buildFilterParams(filters),
      responseType: "blob",
    });
  } catch (error) {
    await readBlobError(error);
    throw error;
  }

  const fileUrl = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = fileUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // free memory later, browsers need a moment to start the download
  setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
}

export function downloadRegistrationsCsv(eventId, filters, fileName) {
  return downloadRegistrationsFile(eventId, filters, fileName, "export.csv");
}

export function downloadRegistrationsExcel(eventId, filters, fileName) {
  return downloadRegistrationsFile(eventId, filters, fileName, "export.xlsx");
}
