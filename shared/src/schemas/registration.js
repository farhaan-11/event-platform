// Zod schema for the public register request (SPEC §3 Public POST /register).
// Here we check only the shape. The answers themselves are checked by
// validateAnswers against the event's own form fields (D12).

import { z } from "zod";
// A MongoDB id is 24 hex characters. An empty or broken id means no ticket was chosen.
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

export const registerSubmitSchema = z.object({
  ticketCategoryId: z
    .string({ error: "Please choose a ticket" })
    .regex(OBJECT_ID_PATTERN, "Please choose a ticket"),
  // { [fieldId]: value }. Each value is checked later with the field's own type.
  answers: z.record(z.string(), z.unknown(), { error: "Answers are required" }),
});
