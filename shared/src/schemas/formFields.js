// Zod schema for Step 3: the registration form fields (SPEC §1 FormField, A2).
// The form builder and the server both use it, so the rules are the same in both places.
// key and isSystem are not listed here, so Zod drops them: only the server sets them.

import { z } from "zod";
import { FIELD_TYPES, OPTION_FIELD_TYPES } from "../constants.js";

const MAX_FIELDS = 30;
const MAX_OPTIONS = 20;

// A MongoDB id is 24 hex characters, e.g. "65f1c2a9b4e8d1f0a2b3c4d5".
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const optionText = z
  .string({ error: "Option is required" })
  .trim()
  .min(1, "Option cannot be empty")
  .max(100, "Option can be at most 100 characters");

// _id is sent for fields that already exist, so the server keeps the same id (D6).
// A new field has no _id.
const formField = z.object({
  _id: z.string().regex(OBJECT_ID_REGEX, "Invalid field id").optional(),
  label: z
    .string({ error: "Label is required" })
    .trim()
    .min(1, "Label is required")
    .max(100, "Label can be at most 100 characters"),
  type: z.enum(FIELD_TYPES, { error: "Choose a valid field type" }),
  required: z.boolean().default(false),
  options: z.array(optionText).default([]),
});

function needsOptions(type) {
  return OPTION_FIELD_TYPES.includes(type);
}

// Dropdown, radio and checkbox need 1 to 20 different options.
function checkOptions(field, context) {
  if (!needsOptions(field.type)) {
    return;
  }

  if (field.options.length === 0) {
    context.addIssue({ code: "custom", path: ["options"], message: "Add at least one option" });
    return;
  }

  if (field.options.length > MAX_OPTIONS) {
    context.addIssue({
      code: "custom",
      path: ["options"],
      message: `You can add at most ${MAX_OPTIONS} options`,
    });
    return;
  }

  // We compare without case, so "Yes" and "yes" count as the same option.
  const seenOptions = new Set();
  for (const option of field.options) {
    const lowerOption = option.toLowerCase();
    if (seenOptions.has(lowerOption)) {
      context.addIssue({
        code: "custom",
        path: ["options"],
        message: `"${option}" is added more than once`,
      });
      return;
    }
    seenOptions.add(lowerOption);
  }
}

// Other types do not use options. We empty the list, so old options
// do not stay behind when the organizer changes a dropdown into a text field.
function removeUnusedOptions(field) {
  if (needsOptions(field.type)) {
    return field;
  }
  return { ...field, options: [] };
}

const checkedFormField = formField.superRefine(checkOptions).transform(removeUnusedOptions);

export const formFieldsSchema = z.object({
  formFields: z
    .array(checkedFormField, { error: "Form fields are required" })
    .max(MAX_FIELDS, `You can add at most ${MAX_FIELDS} fields`),
});
