
import { z } from "zod";
import { PHONE_REGEX } from "../constants.js";

// only http and https links, blocks javascript:
export function isWebLink(text) {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// spaces and dashes removed before checking
export function cleanPhone(phone) {
  const withoutSpaces = phone.replace(/\s/g, "");
  const withoutDashes = withoutSpaces.replace(/-/g, "");
  return withoutDashes;
}

function isValidPhone(phone) {
  return PHONE_REGEX.test(cleanPhone(phone));
}

export const objectIdField = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

export function dateTimeField(message) {
  return z.iso.datetime({ offset: true, error: message });
}

// trim and lowercase the email
export const emailField = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(254, "Email is too long")
  .email("Enter a valid email");

export const phoneField = z
  .string({ error: "Phone is required" })
  .trim()
  .min(1, "Phone is required")
  .refine(isValidPhone, "Enter a valid phone number (10 to 15 digits)")
  .transform(cleanPhone);
