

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

export const EVENT_STATUS = Object.freeze({
  DRAFT: "draft",
  PUBLISHED: "published",
  CANCELLED: "cancelled",
});

export const CLOSED_REASONS = Object.freeze({
  CANCELLED: "cancelled",
  CLOSED: "closed",
  NOT_STARTED: "not_started",
  ENDED: "ended",
  SOLD_OUT: "sold_out",
});

export const ALLOWED_IMAGE_TYPES = Object.freeze(["image/jpeg", "image/png", "image/webp"]);
export const MAX_IMAGE_SIZE_MB = 5;
export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

// no g flag, it breaks repeated .test() calls
export const PHONE_REGEX = /^\+?\d{10,15}$/;
