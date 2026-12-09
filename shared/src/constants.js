// Fixed lists that the client and the server both use (SPEC §2).
// Rule: this code also runs in the browser, so no Node-only code here
// (no fs, no process.env).
// Object.freeze makes each list read-only, so no code can change it by mistake.

// Lists (arrays): used for dropdowns and for Zod / Mongoose enums.

export const FIELD_TYPES = Object.freeze([
  "text",
  "textarea",
  "email",
  "phone",
  "number",
  "date",
  "dropdown",
  "radio",
  "checkbox",
]);

// Field types where the organizer must give a list of options.
export const OPTION_FIELD_TYPES = Object.freeze(["dropdown", "radio", "checkbox"]);

export const SECTION_TYPES = Object.freeze([
  "about",
  "schedule",
  "speakers",
  "sponsors",
  "venue",
  "faqs",
  "contact",
]);

export const FONT_OPTIONS = Object.freeze(["Inter", "Poppins", "Merriweather", "Roboto Slab"]);

// Named values (objects): used when code compares a value,
// e.g. if (event.status === EVENT_STATUS.DRAFT).
// For an enum list use Object.values(EVENT_STATUS).

export const EVENT_STATUS = Object.freeze({
  DRAFT: "draft",
  PUBLISHED: "published",
  CANCELLED: "cancelled",
});

// Why registration is closed (from getRegistrationStatus).
export const CLOSED_REASONS = Object.freeze({
  CANCELLED: "cancelled",
  CLOSED: "closed",
  NOT_STARTED: "not_started",
  ENDED: "ended",
  SOLD_OUT: "sold_out",
});

// Image uploads (logo, banners …): the browser checks these first, the server checks them again.
export const ALLOWED_IMAGE_TYPES = Object.freeze(["image/jpeg", "image/png", "image/webp"]);
export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

// Phone check: an optional "+" then 10 to 15 digits.
// Remove spaces and dashes before testing.
// Never add the "g" flag: it makes .test() give different results on repeat calls.
export const PHONE_REGEX = /^\+?\d{10,15}$/;
