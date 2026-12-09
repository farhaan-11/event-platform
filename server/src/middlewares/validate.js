// Checks req.body with a Zod schema before the controller runs.
// Usage: router.post("/login", validateBody(loginSchema), login);

import { AppError } from "../utils/AppError.js";

// Zod can give many errors for one field (e.g. empty email is both "required"
// and "invalid"). We keep only the first one per field, so the user sees one message.
function getFieldErrors(zodError) {
  const fields = {};

  for (const issue of zodError.issues) {
    const fieldName = issue.path.join(".");

    // We skip errors without a field name (e.g. the body is not an object).
    if (fieldName === "") {
      continue;
    }

    if (!fields[fieldName]) {
      fields[fieldName] = issue.message;
    }
  }

  return fields;
}

export function validateBody(schema) {
  return function validateBodyMiddleware(req, res, next) {
    // With no body, Express 5 leaves req.body undefined. We check an empty object instead.
    const body = req.body || {};
    const result = schema.safeParse(body);

    if (!result.success) {
      throw new AppError(400, "Please fix the highlighted fields", getFieldErrors(result.error));
    }

    // We replace the body with Zod's clean data: trimmed, and unknown fields removed (D11).
    req.body = result.data;
    next();
  };
}
