// Fields that more than one form uses: signup, event details, and later the registration form.
// One copy here keeps the email and phone rules the same everywhere.

import { z } from "zod";
import { PHONE_REGEX } from "../constants.js";

// We accept only http and https links, so a link like "javascript:..." can never be saved.
export function isWebLink(text) {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// We remove spaces and dashes, so "98765 43210" and "+91-98765-43210" are accepted.
export function cleanPhone(phone) {
  const withoutSpaces = phone.replace(/\s/g, "");
  const withoutDashes = withoutSpaces.replace(/-/g, "");
  return withoutDashes;
}

function isValidPhone(phone) {
  return PHONE_REGEX.test(cleanPhone(phone));
}

// A MongoDB id is 24 hex characters, e.g. "65f1c2a9b4e8d1f0a2b3c4d5".
// Lists (form fields, tickets) send it for items that already exist, so the server keeps the id.
export const objectIdField = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

// The browser joins the date and the time and sends one ISO string,
// e.g. "2026-12-20T04:30:00.000Z" (10:00 in India).
export function dateTimeField(message) {
  return z.iso.datetime({ offset: true, error: message });
}

// We trim and lowercase the email, so "Test@Gmail.com " and "test@gmail.com" are the same.
export const emailField = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(254, "Email is too long")
  .email("Enter a valid email");

// We save the phone without spaces and dashes.
export const phoneField = z
  .string({ error: "Phone is required" })
  .trim()
  .min(1, "Phone is required")
  .refine(isValidPhone, "Enter a valid phone number (10 to 15 digits)")
  .transform(cleanPhone);
