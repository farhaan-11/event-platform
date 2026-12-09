// Zod schemas for signup and login (SPEC §1 Organization, §3 Auth).
// The client form and the server both use these, so the rules are the same in both places.
// Zod drops any field that is not listed here (D11).

import { z } from "zod";
import { PHONE_REGEX } from "../constants.js";

// We remove spaces and dashes, so "98765 43210" and "+91-98765-43210" are accepted.
export function cleanPhone(phone) {
  const withoutSpaces = phone.replace(/\s/g, "");
  const withoutDashes = withoutSpaces.replace(/-/g, "");
  return withoutDashes;
}

function isValidPhone(phone) {
  return PHONE_REGEX.test(cleanPhone(phone));
}

// We trim and lowercase the email, so "Test@Gmail.com " and "test@gmail.com" are one account.
const emailField = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .email("Enter a valid email");

export const signupSchema = z.object({
  name: z
    .string({ error: "Organization name is required" })
    .trim()
    .min(1, "Organization name is required")
    .max(100, "Organization name can be at most 100 characters"),

  email: emailField,

  phone: z
    .string({ error: "Phone is required" })
    .trim()
    .min(1, "Phone is required")
    .refine(isValidPhone, "Enter a valid phone number (10 to 15 digits)")
    .transform(cleanPhone),

  // We do not trim the password: a space can be part of it.
  password: z
    .string({ error: "Password is required" })
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password can be at most 100 characters"),

  description: z
    .string()
    .trim()
    .max(1000, "Description can be at most 1000 characters")
    .optional()
    .default(""),
});

// Login only checks that both fields are filled. We never tell which one was wrong.
export const loginSchema = z.object({
  email: emailField,
  password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});
