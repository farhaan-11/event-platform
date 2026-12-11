
import { z } from "zod";
import { emailField, phoneField, isWebLink, dateTimeField } from "./common.js";

function optionalLink(message) {
  return z
    .string()
    .trim()
    .max(500, "Link can be at most 500 characters")
    .refine((text) => text === "" || isWebLink(text), message);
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

export const eventDetailsSchema = eventFields.superRefine(checkEventRules);

export const START_IN_PAST_MESSAGE = "Start time must be in the future";

export function isStartInPast(startAt) {
  return new Date(startAt) < new Date();
}

export const eventCreateSchema = eventDetailsSchema.superRefine((details, context) => {
  const startIsValid = !Number.isNaN(new Date(details.startAt).getTime());
  if (startIsValid && isStartInPast(details.startAt)) {
    context.addIssue({ code: "custom", path: ["startAt"], message: START_IN_PAST_MESSAGE });
  }
});

export const eventUpdateSchema = eventFields.partial();
