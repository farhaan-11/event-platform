
import { z } from "zod";
import { FIELD_TYPES, OPTION_FIELD_TYPES } from "../constants.js";
import { objectIdField } from "./common.js";

const MAX_FIELDS = 30;
const MAX_OPTIONS = 20;

const optionText = z
  .string({ error: "Option is required" })
  .trim()
  .min(1, "Option cannot be empty")
  .max(100, "Option can be at most 100 characters");

const formField = z.object({
  _id: objectIdField.optional(),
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

function removeUnusedOptions(field) {
  if (needsOptions(field.type)) {
    return field;
  }
  return { ...field, options: [] };
}

const checkedFormField = formField.superRefine(checkOptions).transform(removeUnusedOptions);

function checkUniqueLabels(formData, context) {
  const seenLabels = new Set();
  formData.formFields.forEach((field, index) => {
    const lowerLabel = field.label.toLowerCase();
    if (seenLabels.has(lowerLabel)) {
      context.addIssue({
        code: "custom",
        path: ["formFields", index, "label"],
        message: "Another question already has this label",
      });
    }
    seenLabels.add(lowerLabel);
  });
}

export const formFieldsSchema = z
  .object({
    formFields: z
      .array(checkedFormField, { error: "Form fields are required" })
      .max(MAX_FIELDS, `You can add at most ${MAX_FIELDS} fields`),
  })
  .superRefine(checkUniqueLabels);
