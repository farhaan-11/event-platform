// Zod schemas for registrations:
// - registerSubmitSchema: the public register request (SPEC §3 Public POST /register).
// - registrationListQuerySchema: the organizer's list filters (SPEC §3 Registrations).

import { z } from "zod";
import { objectIdField } from "./common.js";

// A MongoDB id is 24 hex characters. An empty or broken id means no ticket was chosen.
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

// Here we check only the shape. The answers themselves are checked by
// validateAnswers against the event's own form fields (D12).
export const registerSubmitSchema = z.object({
  ticketCategoryId: z
    .string({ error: "Please choose a ticket" })
    .regex(OBJECT_ID_PATTERN, "Please choose a ticket"),
  // { [fieldId]: value }. Each value is checked later with the field's own type.
  answers: z.record(z.string(), z.unknown(), { error: "Answers are required" }),
});

export const LIST_DEFAULT_LIMIT = 20;
export const LIST_MAX_LIMIT = 100;

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// "?search=" (an empty box in the URL) means "no filter", the same as leaving it out.
function emptyToUndefined(value) {
  if (value === "") {
    return undefined;
  }
  return value;
}

// "2026-02-30" has the right shape but is not a real day, so we check it too.
function isRealDate(dateText) {
  const date = new Date(`${dateText}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    return false;
  }
  return date.toISOString().startsWith(dateText);
}

const dateOnlyField = z
  .string()
  .regex(DATE_ONLY_PATTERN, "Use the format YYYY-MM-DD")
  .refine(isRealDate, "Enter a real date");

// The "from" day must not be after the "to" day.
// "YYYY-MM-DD" texts sort the same way as the dates, so a text compare is enough.
function isDateRangeInOrder(query) {
  if (!query.from || !query.to) {
    return true;
  }
  return query.from <= query.to;
}

// URL query values always arrive as text, so page and limit are turned into numbers.
export const registrationListQuerySchema = z
  .object({
    search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    ticketCategoryId: z.preprocess(emptyToUndefined, objectIdField.optional()),
    from: z.preprocess(emptyToUndefined, dateOnlyField.optional()),
    to: z.preprocess(emptyToUndefined, dateOnlyField.optional()),
    // "?page=" or "?limit=" (empty box in the URL) means "use the default", the
    // same as leaving the parameter out. Without preprocess, z.coerce.number()
    // would turn "" into 0 and fail .min(1) with a 400.
    page: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int("Page must be a whole number").min(1, "Page must be at least 1").default(1)
    ),
    limit: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number()
        .int("Limit must be a whole number")
        .min(1, "Limit must be at least 1")
        .max(LIST_MAX_LIMIT, `Limit can be at most ${LIST_MAX_LIMIT}`)
        .default(LIST_DEFAULT_LIMIT)
    ),
  })
  .refine(isDateRangeInOrder, { path: ["to"], message: "The end date must be on or after the start date" });
