// Event = one event that an organization creates and manages (SPEC §1 Event).
// Tickets, form fields and the landing page live inside the event,
// because they are always loaded and saved together with it.

import mongoose from "mongoose";
import {
  EVENT_STATUS,
  FIELD_TYPES,
  FONT_OPTIONS,
  PHONE_REGEX,
  SECTION_TYPES,
} from "@app/shared";

// We use this for array limits, e.g. "max 10 ticket categories".
function maxItems(limit) {
  return {
    validator: (list) => list.length <= limit,
    message: `You can add at most ${limit} items here`,
  };
}

// One ticket type, e.g. "VIP" with 50 seats.
// We check "unique name inside the event" with Zod in C6, not here.
const ticketSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 50 },
  quantity: { type: Number, required: true, min: 1 },
  // Only seat booking changes this, never a request body.
  soldCount: { type: Number, default: 0, min: 0 },
});

// One question on the registration form.
// Mongoose keeps each field's _id, so old answers still match after edits.
const formFieldSchema = new mongoose.Schema({
  // key marks the special fields (name, email, phone). Other fields have null.
  key: { type: String, enum: ["name", "email", "phone", null], default: null },
  label: { type: String, required: true, trim: true, maxlength: 100 },
  type: { type: String, required: true, enum: FIELD_TYPES },
  required: { type: Boolean, default: false },
  // Only dropdown, radio and checkbox use options.
  options: { type: [String], default: [] },
  // true for Full Name and Email: the organizer cannot remove or change them.
  isSystem: { type: Boolean, default: false },
});

// One block on the event page (About, Schedule …).
// data has a different shape for each type, so we keep it flexible here.
// Zod checks the exact shape of data in C4.
const sectionSchema = new mongoose.Schema({
  type: { type: String, required: true, enum: SECTION_TYPES },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
});

// _id: false because the landing page is not a list item, it needs no id.
const landingPageSchema = new mongoose.Schema(
  {
    template: { type: String, enum: ["classic"], default: "classic" },
    theme: {
      primaryColor: { type: String, default: "#4F46E5" },
      fontFamily: { type: String, enum: FONT_OPTIONS, default: "Inter" },
      background: { type: String, enum: ["light", "dark"], default: "light" },
    },
    hero: {
      heading: { type: String, required: true, trim: true, maxlength: 150 },
      subheading: { type: String, default: "", trim: true, maxlength: 300 },
    },
    sections: { type: [sectionSchema], default: [], validate: maxItems(7) },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    // Only the server sets this, from the logged-in organization.
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    // Part of the public link: /event/<slug>. Made once from the name, never changed.
    slug: { type: String, required: true, unique: true },

    // Step 1: event details.
    name: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    category: { type: String, required: true, trim: true, maxlength: 50 },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    mode: { type: String, required: true, enum: ["online", "offline"] },
    venue: {
      name: { type: String, default: "", trim: true },
      address: { type: String, default: "", trim: true },
      city: { type: String, default: "", trim: true },
    },
    onlineUrl: { type: String, default: "", trim: true },
    organizerName: { type: String, required: true, trim: true },
    contactEmail: { type: String, required: true, trim: true, lowercase: true },
    contactPhone: { type: String, required: true, match: PHONE_REGEX },
    bannerUrl: { type: String, default: "" },
    logoUrl: { type: String, default: "" },

    // State of the event. Only the publish / unpublish / cancel actions change it.
    status: {
      type: String,
      enum: Object.values(EVENT_STATUS),
      default: EVENT_STATUS.DRAFT,
    },
    registrationsClosed: { type: Boolean, default: false },
    registrationStartAt: { type: Date, default: null },
    registrationEndAt: { type: Date, default: null },

    // Seats for the whole event. Set when tickets are saved (C6).
    maxRegistrations: { type: Number, default: 0, min: 0 },
    // Only seat booking changes this, never a request body.
    registeredCount: { type: Number, default: 0, min: 0 },

    ticketCategories: { type: [ticketSchema], default: [], validate: maxItems(10) },
    formFields: { type: [formFieldSchema], default: [], validate: maxItems(30) },
    landingPage: { type: landingPageSchema, required: true },
  },
  { timestamps: true }
);

// Checks that need more than one field. They run before every save.
// Zod runs the same checks first, so a user never sees these messages.
// They are a safety net, so bad data never reaches the database.
eventSchema.pre("validate", function () {
  if (this.startAt && this.endAt && this.endAt <= this.startAt) {
    this.invalidate("endAt", "End time must be after the start time");
  }

  if (this.mode === "offline") {
    const venue = this.venue;
    if (!venue.name || !venue.address || !venue.city) {
      this.invalidate("venue", "Venue name, address and city are required for an offline event");
    }
  }

  if (this.mode === "online" && !this.onlineUrl) {
    this.invalidate("onlineUrl", "Online link is required for an online event");
  }
});

// The dashboard and the event list load one org's events, newest first.
eventSchema.index({ organizationId: 1, startAt: -1 });

const Event = mongoose.model("Event", eventSchema);

export default Event;
