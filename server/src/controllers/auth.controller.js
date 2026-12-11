
import { sendSuccess } from "../utils/response.js";
import { signupOrganization, loginOrganization } from "../services/auth.service.js";
import { createToken, setAuthCookie, clearAuthCookie } from "../utils/token.js";

export async function signup(req, res) {
  const organization = await signupOrganization(req.body, req.file);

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

export function me(req, res) {
  sendSuccess(res, { org: req.organization.toPublicJSON() });
}

export function logout(req, res) {
  clearAuthCookie(res);
  sendSuccess(res, { message: "Logged out" });
}
