// Calls for the Manage page (SPEC §3 GET /events/:id/stats and /events/:id/registrations).

import { apiClient } from "./client.js";

// Total, seats left and per-ticket numbers of one event.
export async function getEventStats(eventId) {
  const response = await apiClient.get(`/events/${eventId}/stats`);
  return response.data.data;
}

// We send only the filters that have a value, so the URL stays short and clean.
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

// One page of participants → { items, page, limit, total }.
export async function getRegistrations(eventId, filters, page) {
  const response = await apiClient.get(`/events/${eventId}/registrations`, {
    params: { ...buildFilterParams(filters), page: page },
  });
  return response.data.data;
}

// One participant with all their answers.
export async function getRegistration(eventId, registrationId) {
  const response = await apiClient.get(`/events/${eventId}/registrations/${registrationId}`);
  return response.data.data.registration;
}

// With responseType "blob", a server error arrives as a Blob too, so getErrorMessage
// cannot read it. We turn it back into JSON here, so the real message is shown.
async function readBlobError(error) {
  const data = error.response?.data;
  if (!(data instanceof Blob)) {
    return;
  }
  try {
    error.response.data = JSON.parse(await data.text());
  } catch {
    // Not JSON: getErrorMessage then shows its general message.
  }
}

// Downloads the participant file with the current filters (no paging: every matching row).
// We fetch it with axios instead of a plain link, so an error shows on the page
// instead of the browser saving the error as a .csv or .xlsx file.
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

  // We make a temporary link to the file in memory, click it, then free the memory.
  const fileUrl = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = fileUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // We free the memory a little later, because some browsers need a moment to start the download.
  setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
}

// The plain CSV file (PDF: export participants to CSV).
export function downloadRegistrationsCsv(eventId, filters, fileName) {
  return downloadRegistrationsFile(eventId, filters, fileName, "export.csv");
}

// The formatted Excel file: colored heading, good column widths, phone kept as text.
export function downloadRegistrationsExcel(eventId, filters, fileName) {
  return downloadRegistrationsFile(eventId, filters, fileName, "export.xlsx");
}
