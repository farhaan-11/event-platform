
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

// draft gives 404, same as an unknown slug
export async function findVisibleEventBySlug(slug) {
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

function toPublicFormField(field) {
  return {
    _id: field._id,
    label: field.label,
    type: field.type,
    required: field.required,
    options: field.options,
  };
}

function toPublicTicket(event, ticket) {
  return {
    _id: ticket._id,
    name: ticket.name,
    remaining: getTicketRemaining(event, ticket),
  };
}

// pick fields by name, private fields never leak
export function toPublicEvent(event) {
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
    venue: event.mode === "offline" ? event.venue : undefined,
    onlineUrl: event.mode === "online" ? event.onlineUrl : "",
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    bannerUrl: event.bannerUrl,
    logoUrl: event.logoUrl,
    status: event.status,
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

export async function getPublicEvent(slug) {
  const event = await findVisibleEventBySlug(slug);
  const registration = getRegistrationStatus(event, new Date());

  return {
    event: toPublicEvent(event),
    registration: registration,
  };
}
