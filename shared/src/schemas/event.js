// Zod schemas for Step 1: event details (SPEC §1 Event, §3 Events).
// The setup form and the server both use these, so the rules are the same in both places.
// Zod drops slug, status, organizationId and counters, because they are not listed here (D11).

import { z } from "zod";
import { emailField, phoneField } from "./common.js";

// We accept only http and https links, so a link like "javascript:..." can never be saved.
function isWebLink(text) {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// An empty value is allowed here. Rules like "online events need a link" are checked below.
function optionalLink(message) {
  return z
    .string()
    .trim()
    .max(500, "Link can be at most 500 characters")
    .refine((text) => text === "" || isWebLink(text), message);
}

// The browser joins the date and the time and sends one ISO string,
// e.g. "2026-12-20T04:30:00.000Z" (10:00 in India).
function dateTimeField(message) {
  return z.iso.datetime({ offset: true, error: message });
}

function requiredText(label, maxLength) {
  return z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(maxLength, `${label} can be at most ${maxLength} characters`);
}

const venueFields = z.object({
  name: z.string().trim().max(150, "Venue name can be at most 150 characters"),
  address: z.string().trim().max(300, "Address can be at most 300 characters"),
  city: z.string().trim().max(100, "City can be at most 100 characters"),
});

// Every Step 1 field, one by one. No defaults here on purpose: on edit,
// a missing field must stay missing, not turn into "".
const eventFields = z.object({
  name: requiredText("Event name", 150),
  description: requiredText("Description", 5000),
  category: requiredText("Category", 50),
  startAt: dateTimeField("Enter a valid start date and time"),
  endAt: dateTimeField("Enter a valid end date and time"),
  mode: z.enum(["online", "offline"], { error: "Choose online or offline" }),
  venue: venueFields.optional(),
  onlineUrl: optionalLink("Enter a valid link starting with http:// or https://").optional(),
  organizerName: requiredText("Organizer name", 100),
  contactEmail: emailField,
  contactPhone: phoneField,
  bannerUrl: optionalLink("Banner must be a valid image link").optional(),
  logoUrl: optionalLink("Logo must be a valid image link").optional(),
});

// Rules that compare two fields. They need the full form, so only create uses them.
// On edit, the Event model runs the same rules on the saved event plus the changes.
function checkEventRules(details, context) {
  if (new Date(details.endAt) <= new Date(details.startAt)) {
    context.addIssue({
      code: "custom",
      path: ["endAt"],
      message: "End time must be after the start time",
    });
  }

  if (details.mode === "offline") {
    const venue = details.venue;
    if (!venue || !venue.name || !venue.address || !venue.city) {
      context.addIssue({
        code: "custom",
        path: ["venue"],
        message: "Venue name, address and city are required for an offline event",
      });
    }
  }

  if (details.mode === "online" && !details.onlineUrl) {
    context.addIssue({
      code: "custom",
      path: ["onlineUrl"],
      message: "Online link is required for an online event",
    });
  }
}

// POST /api/events: every required field must be there.
export const eventDetailsSchema = eventFields.superRefine(checkEventRules);

// PATCH /api/events/:id: any field may be left out, but a field that is sent must be valid.
export const eventUpdateSchema = eventFields.partial();
