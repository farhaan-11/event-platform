// Checks a participant's answers against the event's form fields (SPEC §2, D12).
// The public form (browser) and the register API (server) both call this,
// so one set of rules decides what is valid.
//
// answers = { [fieldId]: value }. Unknown field ids are ignored.
// Returns { errors: { [fieldId]: message }, values: { [fieldId]: cleanValue } }.

import { emailField, phoneField } from "./schemas/common.js";

const TEXT_MAX_LENGTH = 200;
const TEXTAREA_MAX_LENGTH = 2000;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// "", spaces only, a missing value and an empty list all count as "not answered".
function isEmpty(value) {
  if (value === undefined || value === null) {
    return true;
  }
  if (typeof value === "string") {
    return value.trim() === "";
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  return false;
}

// Each check below returns { error } or { value }.

function checkText(value, maxLength) {
  if (typeof value !== "string") {
    return { error: "Enter a valid value" };
  }
  const text = value.trim();
  if (text.length > maxLength) {
    return { error: `Can be at most ${maxLength} characters` };
  }
  return { value: text };
}

// We reuse the signup email and phone rules, so every form agrees.
function checkEmail(value) {
  const result = emailField.safeParse(value);
  if (!result.success) {
    return { error: "Enter a valid email" };
  }
  return { value: result.data };
}

function checkPhone(value) {
  const result = phoneField.safeParse(value);
  if (!result.success) {
    return { error: "Enter a valid phone number (10 to 15 digits)" };
  }
  return { value: result.data };
}

// A plain number, big enough for anything a participant would type,
// but small enough that JavaScript keeps every digit without losing precision.
const NUMBER_MAX_MAGNITUDE = 1e12;

// A number input in the browser gives a string like "21", so we accept both.
function checkNumber(value) {
  if (typeof value !== "number" && typeof value !== "string") {
    return { error: "Enter a valid number" };
  }
  // We accept only plain decimals like "21" or "-3.5", not "0x1F" or "1e5".
  const isPlainNumber = /^-?\d+(\.\d+)?$/.test(String(value).trim());
  const number = Number(value);
  if (!isPlainNumber || !Number.isFinite(number)) {
    return { error: "Enter a valid number" };
  }
  // A twenty-digit input would pass the regex but lose digits when turned into
  // a JavaScript number, so we reject anything above a sensible cap.
  if (Math.abs(number) > NUMBER_MAX_MAGNITUDE) {
    return { error: "Enter a smaller number" };
  }
  return { value: number };
}

// A sensible year range, so an answer like "0001-01-01" or "9999-12-31" is rejected.
const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

// "2026-02-30" has the right shape but is not a real day, so we also
// turn it into a Date and check that we get the same day back.
function checkDate(value) {
  if (typeof value !== "string" || !DATE_REGEX.test(value)) {
    return { error: "Enter a valid date" };
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    return { error: "Enter a valid date" };
  }
  const sameDay = date.toISOString().slice(0, 10);
  if (sameDay !== value) {
    return { error: "Enter a valid date" };
  }
  const year = Number(value.slice(0, 4));
  if (year < MIN_YEAR || year > MAX_YEAR) {
    return { error: `Enter a year between ${MIN_YEAR} and ${MAX_YEAR}` };
  }
  return { value: value };
}

// Dropdown and radio: exactly one of the organizer's options.
function checkOneOption(value, options) {
  if (typeof value !== "string" || !options.includes(value)) {
    return { error: "Choose one of the given options" };
  }
  return { value: value };
}

// Checkbox: a list, and every ticked item must be one of the options.
function checkManyOptions(value, options) {
  if (!Array.isArray(value)) {
    return { error: "Choose from the given options" };
  }
  for (const item of value) {
    if (!options.includes(item)) {
      return { error: "Choose from the given options" };
    }
  }
  // We remove repeats, so ["A", "A"] is saved as ["A"].
  const uniqueItems = [...new Set(value)];
  return { value: uniqueItems };
}

function checkAnswer(field, value) {
  switch (field.type) {
    case "text":
      return checkText(value, TEXT_MAX_LENGTH);
    case "textarea":
      return checkText(value, TEXTAREA_MAX_LENGTH);
    case "email":
      return checkEmail(value);
    case "phone":
      return checkPhone(value);
    case "number":
      return checkNumber(value);
    case "date":
      return checkDate(value);
    case "dropdown":
    case "radio":
      return checkOneOption(value, field.options);
    case "checkbox":
      return checkManyOptions(value, field.options);
    default:
      return { error: "This field type is not supported" };
  }
}

export function validateAnswers(formFields, answers) {
  const errors = {};
  const values = {};
  // A missing answers object is treated like "nothing was answered".
  const safeAnswers = answers || {};

  for (const field of formFields) {
    // On the server _id is a Mongo ObjectId, in the browser a string. String() handles both.
    const fieldId = String(field._id);
    const value = safeAnswers[fieldId];

    if (isEmpty(value)) {
      if (field.required) {
        errors[fieldId] = "This field is required";
      }
      // An empty optional field is fine. We just do not save a value for it.
      continue;
    }

    const result = checkAnswer(field, value);
    if (result.error) {
      errors[fieldId] = result.error;
    } else {
      values[fieldId] = result.value;
    }
  }

  return { errors, values };
}
