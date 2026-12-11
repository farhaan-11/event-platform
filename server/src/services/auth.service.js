
import Organization from "../models/Organization.js";
import { AppError } from "../utils/AppError.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { uploadImage } from "./upload.service.js";

const INVALID_LOGIN_MESSAGE = "Invalid email or password";
const EMAIL_TAKEN_MESSAGE = "An account with this email already exists";

const DUPLICATE_KEY_CODE = 11000;

// dummy hash, so a wrong email takes the same time as a wrong password
const DUMMY_HASH = await hashPassword("dummy-password-for-timing");

function throwEmailTaken() {
  throw new AppError(409, EMAIL_TAKEN_MESSAGE, { email: EMAIL_TAKEN_MESSAGE });
}

export async function signupOrganization(data, logoFile) {
  const existingOrganization = await Organization.exists({ email: data.email });
  if (existingOrganization) {
    throwEmailTaken();
  }

  let logoUrl = "";
  if (logoFile) {
    logoUrl = await uploadImage(logoFile);
  }

  const passwordHash = await hashPassword(data.password);

  try {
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
    if (error.code === DUPLICATE_KEY_CODE) {
      throwEmailTaken();
    }
    throw error;
  }
}

export async function loginOrganization(email, password) {
  const organization = await Organization.findOne({ email: email }).select("+passwordHash");

  if (!organization) {
    await verifyPassword(password, DUMMY_HASH);
    throw new AppError(401, INVALID_LOGIN_MESSAGE);
  }

  const isPasswordCorrect = await verifyPassword(password, organization.passwordHash);
  if (!isPasswordCorrect) {
    throw new AppError(401, INVALID_LOGIN_MESSAGE);
  }

  if (!organization.isActive) {
    throw new AppError(403, "This account has been deactivated");
  }

  return organization;
}
