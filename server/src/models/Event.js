
import mongoose from "mongoose";
import {
  EVENT_STATUS,
  FIELD_TYPES,
  FONT_OPTIONS,
  PHONE_REGEX,
  SECTION_TYPES,
} from "@app/shared";

function maxItems(limit) {
  return {
    validator: (list) => list.length <= limit,
    message: `You can add at most ${limit} items here`,
  };
}

const ticketSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 50 },
  quantity: { type: Number, required: true, min: 1 },
  // only seat booking changes this
  soldCount: { type: Number, default: 0, min: 0 },
});

const formFieldSchema = new mongoose.Schema({
  key: { type: String, enum: ["name", "email", "phone", null], default: null },
  label: { type: String, required: true, trim: true, maxlength: 100 },
  type: { type: String, required: true, enum: FIELD_TYPES },
  required: { type: Boolean, default: false },
  options: { type: [String], default: [] },
  isSystem: { type: Boolean, default: false },
});

const sectionSchema = new mongoose.Schema({
  type: { type: String, required: true, enum: SECTION_TYPES },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
});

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
    // set by the server only
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    // public link, made once, never changes
    slug: { type: String, required: true, unique: true },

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

    status: {
      type: String,
      enum: Object.values(EVENT_STATUS),
      default: EVENT_STATUS.DRAFT,
    },
    registrationsClosed: { type: Boolean, default: false },
    registrationStartAt: { type: Date, default: null },
    registrationEndAt: { type: Date, default: null },

    maxRegistrations: { type: Number, default: 0, min: 0 },
    // only seat booking changes this
    registeredCount: { type: Number, default: 0, min: 0 },

    ticketCategories: { type: [ticketSchema], default: [], validate: maxItems(10) },
    formFields: { type: [formFieldSchema], default: [], validate: maxItems(30) },
    landingPage: { type: landingPageSchema, required: true },
  },
  { timestamps: true }
);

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

eventSchema.index({ organizationId: 1, startAt: -1 });

const Event = mongoose.model("Event", eventSchema);

export default Event;
