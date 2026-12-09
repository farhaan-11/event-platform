// Controllers only handle req/res. The real work is in services/auth.service.js.
// req.body is already checked by validateBody (see routes/auth.routes.js).

import { sendSuccess } from "../utils/response.js";
import { signupOrganization, loginOrganization } from "../services/auth.service.js";
import { createToken, setAuthCookie, clearAuthCookie } from "../utils/token.js";

export async function signup(req, res) {
  // req.file is the logo, or undefined if the user did not choose one.
  const organization = await signupOrganization(req.body, req.file);

  // We log the new organization in straight away.
  const token = createToken(organization._id);
  setAuthCookie(res, token);

  sendSuccess(res, { org: organization.toPublicJSON() }, 201);
}

export async function login(req, res) {
  const organization = await loginOrganization(req.body.email, req.body.password);

  const token = createToken(organization._id);
  setAuthCookie(res, token);

  sendSuccess(res, { org: organization.toPublicJSON() });
}

// requireAuth has already loaded the organization, so we only send it back.
export function me(req, res) {
  sendSuccess(res, { org: req.organization.toPublicJSON() });
}

export function logout(req, res) {
  clearAuthCookie(res);
  sendSuccess(res, { message: "Logged out" });
}
