
import { getFieldErrors } from "@app/shared";
import { AppError } from "../utils/AppError.js";

export function validateBody(schema) {
  return function validateBodyMiddleware(req, res, next) {
    const body = req.body || {};
    const result = schema.safeParse(body);

    if (!result.success) {
      throw new AppError(400, "Please fix the highlighted fields", getFieldErrors(result.error));
    }

    // keep only clean data, unknown fields dropped
    req.body = result.data;
    next();
  };
}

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
