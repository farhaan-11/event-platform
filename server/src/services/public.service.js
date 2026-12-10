// Business logic for the public event page (SPEC §3 Public). Nobody is logged in here,
// so we send only fields that are safe for anyone to see.

import { EVENT_STATUS } from "@app/shared";
import Event from "../models/Event.js";
import { AppError } from "../utils/AppError.js";
import {
  getRegistrationStatus,
  getEventRemaining,
  getTicketRemaining,
} from "../utils/registrationStatus.js";

function throwEventNotFound() {
  throw new AppError(404, "Event not found");
}

// Loads a published or cancelled event by its slug. A draft gives 404,
// the same as a slug that does not exist, so drafts stay private.
export async function findVisibleEventBySlug(slug) {
  // Slugs are always lowercase, so "/event/TechFest" still finds "techfest".
  const cleanSlug = String(slug).toLowerCase();

  const event = await Event.findOne({ slug: cleanSlug }).populate("organizationId", "name logoUrl");
  if (!event) {
    throwEventNotFound();
  }
  if (event.status === EVENT_STATUS.DRAFT) {
    throwEventNotFound();
  }

  return event;
}

// Only what the form needs. "key" and "isSystem" are for the organizer, not visitors.
function toPublicFormField(field) {
  return {
    _id: field._id,
    label: field.label,
    type: field.type,
    required: field.required,
    options: field.options,
  };
}

// We send seats left, never soldCount, so raw sales numbers stay private.
function toPublicTicket(event, ticket) {
  return {
    _id: ticket._id,
    name: ticket.name,
    remaining: getTicketRemaining(event, ticket),
  };
}

// We pick each field by name. If a new private field is added to the model later,
// it will not leak here by accident. The organizer's preview uses it too (D20).
export function toPublicEvent(event) {
  // populate() gave us the organization. If it was ever removed, we show empty values, not a crash.
  let organization = event.organizationId;
  if (!organization) {
    organization = { name: "", logoUrl: "" };
  }

  return {
    name: event.name,
    slug: event.slug,
    description: event.description,
    category: event.category,
    startAt: event.startAt,
    endAt: event.endAt,
    mode: event.mode,
    // We send only the data of the current mode, so an old meeting link or venue never leaks.
    venue: event.mode === "offline" ? event.venue : undefined,
    onlineUrl: event.mode === "online" ? event.onlineUrl : "",
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    bannerUrl: event.bannerUrl,
    logoUrl: event.logoUrl,
    status: event.status,
    // The page needs these to say "Registration opens on …" or "closed on …".
    registrationStartAt: event.registrationStartAt,
    registrationEndAt: event.registrationEndAt,
    landingPage: event.landingPage,
    formFields: event.formFields.map(toPublicFormField),
    tickets: event.ticketCategories.map((ticket) => toPublicTicket(event, ticket)),
    eventRemaining: getEventRemaining(event),
    organization: {
      name: organization.name,
      logoUrl: organization.logoUrl,
    },
  };
}

// The public page data plus "is registration open right now, and if not, why" (D8).
export async function getPublicEvent(slug) {
  const event = await findVisibleEventBySlug(slug);
  const registration = getRegistrationStatus(event, new Date());

  return {
    event: toPublicEvent(event),
    registration: registration,
  };
}
