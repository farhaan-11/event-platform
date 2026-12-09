// Runs before every 🔒 route. It finds the logged-in organization from the cookie
// and puts it on req.organization, so controllers never trust an id from the client.

import mongoose from "mongoose";
import Organization from "../models/Organization.js";
import { AppError } from "../utils/AppError.js";
import { TOKEN_COOKIE_NAME, readToken } from "../utils/token.js";

const NOT_LOGGED_IN_MESSAGE = "Please log in";

export async function requireAuth(req, res, next) {
  const token = req.cookies[TOKEN_COOKIE_NAME];
  if (!token) {
    throw new AppError(401, NOT_LOGGED_IN_MESSAGE);
  }

  // readToken gives null if the token is broken, changed or expired.
  const organizationId = readToken(token);
  if (!organizationId) {
    throw new AppError(401, NOT_LOGGED_IN_MESSAGE);
  }

  // A bad id format would make findById throw, and the user would get a 500.
  if (!mongoose.isValidObjectId(organizationId)) {
    throw new AppError(401, NOT_LOGGED_IN_MESSAGE);
  }

  // We read the organization on every request, so a deactivated account
  // is blocked at once, even if its cookie is still valid.
  const organization = await Organization.findById(organizationId);

  // The account was deleted after the cookie was given.
  if (!organization) {
    throw new AppError(401, NOT_LOGGED_IN_MESSAGE);
  }

  if (!organization.isActive) {
    throw new AppError(403, "This account has been deactivated");
  }

  req.organization = organization;
  next();
}
