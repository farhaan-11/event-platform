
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

export async function exportRegistrations(req, res) {
  const { fileName, csvText } = await registrationService.exportRegistrationsCsv(
    req.params.id,
    req.organization._id,
    req.validatedQuery
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
  // private data, no caching
  res.setHeader("Cache-Control", "no-store");
  res.send(csvText);
}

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
