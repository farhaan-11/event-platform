// Checks req.body or req.query with a Zod schema before the controller runs.
// Usage: router.post("/login", validateBody(loginSchema), login);

import { getFieldErrors } from "@app/shared";
import { AppError } from "../utils/AppError.js";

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

// The URL query is user input too, so we check it the same way.
// Express 5 does not let us replace req.query, so the clean data goes in req.validatedQuery.
export function validateQuery(schema) {
  return function validateQueryMiddleware(req, res, next) {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      throw new AppError(400, "Please fix the highlighted fields", getFieldErrors(result.error));
    }

    req.validatedQuery = result.data;
    next();
  };
}
