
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

  // password is not trimmed, spaces count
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

// login never says which field was wrong
export const loginSchema = z.object({
  email: emailField,
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required")
    .max(100, "Password is too long"),
});
