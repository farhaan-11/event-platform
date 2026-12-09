// Controllers for the public event page. No login: anyone with the link can call these.

import { sendSuccess } from "../utils/response.js";
import * as publicService from "../services/public.service.js";
import * as registrationService from "../services/registration.service.js";

export async function getPublicEvent(req, res) {
  const pageData = await publicService.getPublicEvent(req.params.slug);
  sendSuccess(res, pageData);
}

export async function registerForEvent(req, res) {
  const result = await registrationService.registerForEvent(req.params.slug, req.body);
  sendSuccess(res, result, 201);
}

export async function getConfirmation(req, res) {
  const confirmation = await registrationService.getConfirmation(req.params.slug, req.params.code);
  sendSuccess(res, confirmation);
}
