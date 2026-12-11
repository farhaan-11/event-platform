
import { z } from "zod";
import { objectIdField } from "./common.js";

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

export const registerSubmitSchema = z.object({
  ticketCategoryId: z
    .string({ error: "Please choose a ticket" })
    .regex(OBJECT_ID_PATTERN, "Please choose a ticket"),
  answers: z.record(z.string(), z.unknown(), { error: "Answers are required" }),
});

export const LIST_DEFAULT_LIMIT = 20;
export const LIST_MAX_LIMIT = 100;

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function emptyToUndefined(value) {
  if (value === "") {
    return undefined;
  }
  return value;
}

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

function isDateRangeInOrder(query) {
  if (!query.from || !query.to) {
    return true;
  }
  return query.from <= query.to;
}

export const registrationListQuerySchema = z
  .object({
    search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    ticketCategoryId: z.preprocess(emptyToUndefined, objectIdField.optional()),
    from: z.preprocess(emptyToUndefined, dateOnlyField.optional()),
    to: z.preprocess(emptyToUndefined, dateOnlyField.optional()),
    // empty page or limit in the URL means use the default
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
