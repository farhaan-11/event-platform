// Business logic for signup and login. No req/res here: only data in, data out.

import Organization from "../models/Organization.js";
import { AppError } from "../utils/AppError.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { uploadImage } from "./upload.service.js";

const INVALID_LOGIN_MESSAGE = "Invalid email or password";
const EMAIL_TAKEN_MESSAGE = "An account with this email already exists";

// MongoDB's error code when a unique index stops a duplicate.
const DUPLICATE_KEY_CODE = 11000;

// Used when the email is not found: we still run one hash check, so a wrong email
// takes as long as a wrong password and the response time does not reveal which emails exist.
const DUMMY_HASH = await hashPassword("dummy-password-for-timing");

function throwEmailTaken() {
  throw new AppError(409, EMAIL_TAKEN_MESSAGE, { email: EMAIL_TAKEN_MESSAGE });
}

// data is already checked and cleaned by signupSchema. logoFile is optional.
export async function signupOrganization(data, logoFile) {
  // We check first, so the user gets a clear message in the normal case.
  const existingOrganization = await Organization.exists({ email: data.email });
  if (existingOrganization) {
    throwEmailTaken();
  }

  // We upload the logo only after the email check, so a duplicate signup uploads nothing.
  let logoUrl = "";
  if (logoFile) {
    logoUrl = await uploadImage(logoFile);
  }

  const passwordHash = await hashPassword(data.password);

  try {
    // We list each field by name, so nothing else from the request can reach the DB.
    const organization = await Organization.create({
      name: data.name,
      email: data.email,
      phone: data.phone,
      description: data.description,
      logoUrl: logoUrl,
      passwordHash: passwordHash,
    });
    return organization;
  } catch (error) {
    // Two signups with one email at the same moment: the unique index stops the second.
    if (error.code === DUPLICATE_KEY_CODE) {
      throwEmailTaken();
    }
    throw error;
  }
}

export async function loginOrganization(email, password) {
  // passwordHash has select: false, so we ask for it here on purpose.
  const organization = await Organization.findOne({ email: email }).select("+passwordHash");

  if (!organization) {
    await verifyPassword(password, DUMMY_HASH);
    throw new AppError(401, INVALID_LOGIN_MESSAGE);
  }

  const isPasswordCorrect = await verifyPassword(password, organization.passwordHash);
  if (!isPasswordCorrect) {
    throw new AppError(401, INVALID_LOGIN_MESSAGE);
  }

  // We check this only after the password is right, so a stranger cannot
  // find out that an account was deactivated.
  if (!organization.isActive) {
    throw new AppError(403, "This account has been deactivated");
  }

  return organization;
}
