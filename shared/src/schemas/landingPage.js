// Zod schema for Step 2: the event's landing page (SPEC §1 LandingPage, D15, D21).
// The page editor and the server both use it, so the rules are the same in both places.
// Mongoose stores section "data" as a free object, so this file is the real check of its shape.

import { z } from "zod";
import { FONT_OPTIONS } from "../constants.js";
import { isWebLink } from "./common.js";

// A color like "#4F46E5": "#" and then 6 hex digits.
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const MAX_SECTIONS = 7;

function requiredText(label, maxLength) {
  return z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(maxLength, `${label} can be at most ${maxLength} characters`);
}

// Text the organizer may leave empty. A missing value becomes "".
function optionalText(label, maxLength) {
  return z
    .string()
    .trim()
    .max(maxLength, `${label} can be at most ${maxLength} characters`)
    .default("");
}

// An image link that may be empty. Only http and https links are allowed.
const optionalImageLink = z
  .string()
  .trim()
  .max(500, "Image link can be at most 500 characters")
  .refine((text) => text === "" || isWebLink(text), "Image must be a valid link")
  .default("");

// ---------- Section data, one schema per section type ----------

const aboutData = z.object({
  content: requiredText("About text", 5000),
  highlights: z
    .array(requiredText("Highlight", 150))
    .max(10, "You can add at most 10 highlights")
    .default([]),
  imageUrl: optionalImageLink,
});

const scheduleItem = z.object({
  time: requiredText("Time", 20),
  title: requiredText("Title", 150),
  description: optionalText("Description", 500),
});

const scheduleData = z.object({
  items: z.array(scheduleItem).max(30, "You can add at most 30 schedule items").default([]),
});

// A website link that may be empty. Only http and https, so "javascript:..." can never be saved.
function optionalWebLink(label) {
  return z
    .string()
    .trim()
    .max(500, `${label} can be at most 500 characters`)
    .refine((text) => text === "" || isWebLink(text), `${label} must be a valid link (https://...)`)
    .default("");
}

const speakerItem = z.object({
  name: requiredText("Name", 100),
  designation: optionalText("Designation", 100),
  bio: optionalText("Bio", 500),
  photoUrl: optionalImageLink,
});

const speakersData = z.object({
  items: z.array(speakerItem).max(20, "You can add at most 20 speakers").default([]),
});

const sponsorItem = z.object({
  name: requiredText("Name", 100),
  logoUrl: optionalImageLink,
  website: optionalWebLink("Website"),
});

const sponsorsData = z.object({
  items: z.array(sponsorItem).max(20, "You can add at most 20 sponsors").default([]),
});

const faqItem = z.object({
  question: requiredText("Question", 200),
  answer: requiredText("Answer", 1000),
});

const faqsData = z.object({
  items: z.array(faqItem).max(20, "You can add at most 20 questions").default([]),
});

// Venue shows the event's own address or online link from Step 1 (D16).
// The organizer can add a map link and a note, e.g. "Gate 2, near the parking".
const venueData = z.object({
  mapUrl: optionalWebLink("Map link"),
  notes: optionalText("Notes", 500),
});

// Contact shows the event's own organizer name, email and phone (D16).
// The organizer can only add a short note here.
const contactData = z.object({
  note: optionalText("Note", 500),
});

// ---------- One section = type + title + data ----------

// We build each section schema the same way, only "type" and "data" change.
function sectionOf(type, dataSchema) {
  return z.object({
    type: z.literal(type),
    title: requiredText("Section title", 100),
    data: dataSchema,
  });
}

// "type" decides which data schema Zod uses (D15).
// All 7 section types from the PDF (SECTION_TYPES in constants).
const sectionSchema = z.discriminatedUnion(
  "type",
  [
    sectionOf("about", aboutData),
    sectionOf("schedule", scheduleData),
    sectionOf("speakers", speakersData),
    sectionOf("sponsors", sponsorsData),
    sectionOf("venue", venueData),
    sectionOf("faqs", faqsData),
    sectionOf("contact", contactData),
  ],
  { error: "This section type is not supported" }
);

// Each section type may appear only once on a page (D15).
function checkNoRepeatedSections(sections, context) {
  const seenTypes = new Set();

  sections.forEach((section, index) => {
    if (seenTypes.has(section.type)) {
      context.addIssue({
        code: "custom",
        path: [index, "type"],
        message: "This section is already on the page",
      });
    }
    seenTypes.add(section.type);
  });
}

// ---------- The whole landing page ----------

const themeSchema = z.object(
  {
    primaryColor: z
      .string({ error: "Color is required" })
      .regex(HEX_COLOR_REGEX, "Color must look like #4F46E5"),
    fontFamily: z.enum(FONT_OPTIONS, { error: "Choose a font from the list" }),
    background: z.enum(["light", "dark"], { error: "Choose light or dark" }),
  },
  { error: "Theme is required" }
);

const heroSchema = z.object(
  {
    heading: requiredText("Page heading", 150),
    subheading: optionalText("Subheading", 300),
  },
  { error: "Page heading is required" }
);

// PUT /api/events/:id/landing-page: the whole page is sent and saved together (D21).
export const landingPageSchema = z.object({
  template: z.enum(["classic"], { error: "Choose a template" }),
  theme: themeSchema,
  hero: heroSchema,
  sections: z
    .array(sectionSchema, { error: "Sections must be a list" })
    .max(MAX_SECTIONS, `You can add at most ${MAX_SECTIONS} sections`)
    .superRefine(checkNoRepeatedSections),
});
