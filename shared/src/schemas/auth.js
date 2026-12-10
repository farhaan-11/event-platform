// Zod schemas for signup and login (SPEC §1 Organization, §3 Auth).
// The client form and the server both use these, so the rules are the same in both places.
// Zod drops any field that is not listed here (D11).

import { z } from "zod";
import { emailField, phoneField } from "./common.js";

export const signupSchema = z.object({
  name: z
    .string({ error: "Organization name is required" })
    .trim()
    .min(1, "Organization name is required")
    .max(100, "Organization name can be at most 100 characters"),

  email: emailField,

  phone: phoneField,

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
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required")
    .max(100, "Password is too long"),
});
