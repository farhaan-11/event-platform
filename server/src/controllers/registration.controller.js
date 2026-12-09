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
