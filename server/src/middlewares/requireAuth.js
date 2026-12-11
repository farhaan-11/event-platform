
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

  const organizationId = readToken(token);
  if (!organizationId) {
    throw new AppError(401, NOT_LOGGED_IN_MESSAGE);
  }

  if (!mongoose.isValidObjectId(organizationId)) {
    throw new AppError(401, NOT_LOGGED_IN_MESSAGE);
  }

  // read the org on every request, so a blocked account stops at once
  const organization = await Organization.findById(organizationId);

  if (!organization) {
    throw new AppError(401, NOT_LOGGED_IN_MESSAGE);
  }

  if (!organization.isActive) {
    throw new AppError(403, "This account has been deactivated");
  }

  req.organization = organization;
  next();
}
