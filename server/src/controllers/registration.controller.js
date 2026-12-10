// Controllers only handle req/res. The real work is in services/registration.service.js.
// requireAuth has set req.organization, and validateQuery has set req.validatedQuery.

import { sendSuccess } from "../utils/response.js";
import * as registrationService from "../services/registration.service.js";

export async function listRegistrations(req, res) {
  const result = await registrationService.listRegistrations(
    req.params.id,
    req.organization._id,
    req.validatedQuery
  );
  sendSuccess(res, result);
}

export async function getRegistration(req, res) {
  const registration = await registrationService.getRegistrationDetail(
    req.params.id,
    req.organization._id,
    req.params.regId
  );
  sendSuccess(res, { registration });
}

// A file, not JSON: the browser saves it as "<slug>-participants.csv".
// Errors (404, 400) still go through errorHandler as normal JSON.
export async function exportRegistrations(req, res) {
  const { fileName, csvText } = await registrationService.exportRegistrationsCsv(
    req.params.id,
    req.organization._id,
    req.validatedQuery
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
  // Participant data is private, so no browser or proxy may keep a copy.
  res.setHeader("Cache-Control", "no-store");
  res.send(csvText);
}

// Same idea as the CSV, but the file is a formatted Excel sheet (.xlsx).
export async function exportRegistrationsExcel(req, res) {
  const { fileName, excelBuffer } = await registrationService.exportRegistrationsExcel(
    req.params.id,
    req.organization._id,
    req.validatedQuery
  );

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
  res.setHeader("Cache-Control", "no-store");
  res.send(Buffer.from(excelBuffer));
}
