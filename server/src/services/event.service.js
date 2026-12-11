
import mongoose from "mongoose";
import { EVENT_STATUS, OPTION_FIELD_TYPES, START_IN_PAST_MESSAGE, isStartInPast } from "@app/shared";
import Event from "../models/Event.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";
import { defaultFormFields, defaultLandingPage } from "../utils/eventDefaults.js";
import {
  getEventRemaining,
  getTicketRemaining,
  getRegistrationStatus,
} from "../utils/registrationStatus.js";
import { toPublicEvent } from "./public.service.js";

const DUPLICATE_KEY_CODE = 11000;
const MAX_CREATE_TRIES = 3;

function throwEventNotFound() {
  throw new AppError(404, "Event not found");
}

// another org's event gives 404, not 403
export async function getOwnedEvent(eventId, organizationId) {
  if (!mongoose.isValidObjectId(eventId)) {
    throwEventNotFound();
  }

  const event = await Event.findOne({ _id: eventId, organizationId: organizationId });
  if (!event) {
    throwEventNotFound();
  }

  return event;
}

function toEventSummary(event) {
  return {
    id: event._id.toString(),
    name: event.name,
    slug: event.slug,
    status: event.status,
    startAt: event.startAt,
    endAt: event.endAt,
    registeredCount: event.registeredCount,
    maxRegistrations: event.maxRegistrations,
    bannerUrl: event.bannerUrl,
    mode: event.mode,
    city: event.venue ? event.venue.city : "",
  };
}

export async function listEvents(organizationId) {
  const events = await Event.find({ organizationId: organizationId })
    .select("name slug status startAt endAt registeredCount maxRegistrations bannerUrl mode venue.city")
    .sort({ startAt: -1 });

  return events.map(toEventSummary);
}

async function findFreeSlug(name) {
  const baseSlug = slugify(name);

  const sameSlugEvents = await Event.find({ slug: { $regex: `^${baseSlug}(-\\d+)?$` } }).select("slug");
  const takenSlugs = new Set(sameSlugEvents.map((event) => event.slug));

  if (!takenSlugs.has(baseSlug)) {
    return baseSlug;
  }

  let number = 2;
  while (takenSlugs.has(`${baseSlug}-${number}`)) {
    number = number + 1;
  }
  return `${baseSlug}-${number}`;
}

function isSlugTakenError(error) {
  return error.code === DUPLICATE_KEY_CODE && error.keyPattern && error.keyPattern.slug;
}

export async function createEvent(organizationId, details) {
  for (let attempt = 1; attempt <= MAX_CREATE_TRIES; attempt++) {
    const slug = await findFreeSlug(details.name);

    try {
      const event = await Event.create({
        organizationId: organizationId,
        slug: slug,
        name: details.name,
        description: details.description,
        category: details.category,
        startAt: details.startAt,
        endAt: details.endAt,
        mode: details.mode,
        venue: details.venue,
        onlineUrl: details.onlineUrl,
        organizerName: details.organizerName,
        contactEmail: details.contactEmail,
        contactPhone: details.contactPhone,
        bannerUrl: details.bannerUrl,
        logoUrl: details.logoUrl,
        formFields: defaultFormFields(),
        landingPage: defaultLandingPage(details.name, details.description),
      });
      return event;
    } catch (error) {
      if (!isSlugTakenError(error)) {
        throw error;
      }
    }
  }

  throw new AppError(409, "Could not create the event right now, please try again");
}

function checkPublishedEventDates(event) {
  const problems = getPublishProblems(event);

  if (problems.registrationEndAt) {
    throw new AppError(400, "Please fix the highlighted fields", {
      endAt: "Registration closes after this time. Change the registration end in Step 4 first.",
    });
  }
}

export async function updateEvent(eventId, organizationId, changes) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError(409, "A cancelled event cannot be edited");
  }

  const isStartChanged = changes.startAt && new Date(changes.startAt).getTime() !== event.startAt.getTime();
  if (isStartChanged && isStartInPast(changes.startAt)) {
    throw new AppError(400, "Please fix the highlighted fields", { startAt: START_IN_PAST_MESSAGE });
  }

  // clear the old fields of the other mode
  if (changes.mode && changes.mode !== event.mode) {
    if (changes.mode === "online") {
      event.venue = undefined;
    } else {
      event.onlineUrl = "";
    }
  }

  event.set(changes);

  if (event.status === EVENT_STATUS.PUBLISHED) {
    checkPublishedEventDates(event);
  }

  await event.save();

  return event;
}

export async function updateLandingPage(eventId, organizationId, landingPage) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError(409, "A cancelled event cannot be edited");
  }

  event.landingPage = landingPage;
  await event.save();

  return event.landingPage;
}

function buildFormField(sentField, savedField) {
  if (savedField && savedField.isSystem) {
    return savedField;
  }

  if (!savedField) {
    return {
      key: null,
      label: sentField.label,
      type: sentField.type,
      required: sentField.required,
      options: sentField.options,
      isSystem: false,
    };
  }

  let type = sentField.type;
  if (savedField.key) {
    type = savedField.type;
  }

  let options = [];
  if (OPTION_FIELD_TYPES.includes(type)) {
    options = sentField.options;
  }

  return {
    _id: savedField._id,
    key: savedField.key,
    label: sentField.label,
    type: type,
    required: sentField.required,
    options: options,
    isSystem: false,
  };
}

export async function updateFormFields(eventId, organizationId, sentFields) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError(409, "A cancelled event cannot be edited");
  }

  const savedFieldsById = new Map();
  for (const savedField of event.formFields) {
    savedFieldsById.set(String(savedField._id), savedField);
  }
  const usedIds = new Set();

  const newFields = [];
  for (const sentField of sentFields) {
    const sentId = String(sentField._id || "").toLowerCase();
    let savedField = savedFieldsById.get(sentId);
    if (savedField && usedIds.has(sentId)) {
      savedField = undefined;
    }
    if (savedField) {
      usedIds.add(sentId);
    }
    newFields.push(buildFormField(sentField, savedField));
  }

  for (const savedField of event.formFields) {
    const isRemoved = !usedIds.has(String(savedField._id));
    if (savedField.isSystem && isRemoved) {
      throw new AppError(400, `"${savedField.label}" cannot be removed from the form`);
    }
  }

  event.formFields = newFields;
  await event.save();

  return event.formFields;
}

const MAX_TICKET_SAVE_TRIES = 3;

function buildTicketCategories(savedCategories, sentCategories) {
  const savedById = new Map();
  for (const savedCategory of savedCategories) {
    savedById.set(String(savedCategory._id), savedCategory);
  }

  const fieldErrors = {};
  const keptIds = new Set();
  const categories = [];

  sentCategories.forEach((sentCategory, index) => {
    const sentId = sentCategory._id ? String(sentCategory._id).toLowerCase() : "";
    let savedCategory = savedById.get(sentId);
    if (savedCategory && keptIds.has(sentId)) {
      savedCategory = undefined;
    }

    if (!savedCategory) {
      categories.push({ name: sentCategory.name, quantity: sentCategory.quantity, soldCount: 0 });
      return;
    }

    keptIds.add(sentId);

    if (sentCategory.quantity < savedCategory.soldCount) {
      fieldErrors[`ticketCategories.${index}.quantity`] =
        `${savedCategory.soldCount} people already registered, so seats cannot be below ${savedCategory.soldCount}`;
    }

    categories.push({
      _id: savedCategory._id,
      name: sentCategory.name,
      quantity: sentCategory.quantity,
      soldCount: savedCategory.soldCount,
    });
  });

  for (const savedCategory of savedCategories) {
    const isRemoved = !keptIds.has(String(savedCategory._id));
    if (isRemoved && savedCategory.soldCount > 0) {
      fieldErrors.ticketCategories = `"${savedCategory.name}" has registrations, so it cannot be removed`;
    }
  }

  return { categories, fieldErrors };
}

function chooseMaxRegistrations(sentMax, categories) {
  if (sentMax) {
    return sentMax;
  }
  let totalSeats = 0;
  for (const category of categories) {
    totalSeats = totalSeats + category.quantity;
  }
  return totalSeats;
}

function buildTicketUpdate(event, ticketData) {
  const built = buildTicketCategories(event.ticketCategories, ticketData.ticketCategories);
  const fieldErrors = built.fieldErrors;

  const maxRegistrations = chooseMaxRegistrations(ticketData.maxRegistrations, built.categories);
  if (maxRegistrations < event.registeredCount) {
    fieldErrors.maxRegistrations =
      `${event.registeredCount} people already registered, so the limit cannot be below ${event.registeredCount}`;
  }

  const registrationEndAt = new Date(ticketData.registrationEndAt);
  if (registrationEndAt > event.endAt) {
    fieldErrors.registrationEndAt = "Registration must end before the event ends";
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError(400, "Please fix the highlighted fields", fieldErrors);
  }

  return {
    ticketCategories: built.categories,
    maxRegistrations: maxRegistrations,
    registrationStartAt: new Date(ticketData.registrationStartAt),
    registrationEndAt: registrationEndAt,
  };
}

// write only if registeredCount is unchanged
export async function updateTickets(eventId, organizationId, ticketData) {
  for (let attempt = 1; attempt <= MAX_TICKET_SAVE_TRIES; attempt++) {
    const event = await getOwnedEvent(eventId, organizationId);

    if (event.status === EVENT_STATUS.CANCELLED) {
      throw new AppError(409, "A cancelled event cannot be edited");
    }

    const changes = buildTicketUpdate(event, ticketData);

    const result = await Event.updateOne(
      {
        _id: event._id,
        organizationId: organizationId,
        registeredCount: event.registeredCount,
        status: { $ne: EVENT_STATUS.CANCELLED },
      },
      { $set: changes },
      { runValidators: true }
    );

    if (result.matchedCount === 1) {
      return getOwnedEvent(eventId, organizationId);
    }
  }

  throw new AppError(409, "Many people are registering right now. Please try saving again.");
}

export function getPublishProblems(event) {
  const problems = {};

  if (event.ticketCategories.length === 0) {
    problems.ticketCategories = "Add at least 1 ticket category (Step 4)";
  }

  const hasStart = Boolean(event.registrationStartAt);
  const hasEnd = Boolean(event.registrationEndAt);

  if (!hasStart) {
    problems.registrationStartAt = "Set when registration opens (Step 4)";
  }
  if (!hasEnd) {
    problems.registrationEndAt = "Set when registration closes (Step 4)";
  }

  if (hasStart && hasEnd && event.registrationStartAt >= event.registrationEndAt) {
    problems.registrationEndAt = "Registration must close after it opens (Step 4)";
  }

  if (hasEnd && event.registrationEndAt > event.endAt) {
    problems.registrationEndAt = "Registration must close before the event ends (Step 4)";
  }

  return problems;
}

// one conditional update, a second click gets 409
async function changeStatus(event, organizationId, oldStatus, newStatus, actionName) {
  if (event.status !== oldStatus) {
    throw new AppError(409, `Cannot ${actionName} when status is ${event.status}`);
  }

  const result = await Event.updateOne(
    { _id: event._id, organizationId: organizationId, status: oldStatus },
    { $set: { status: newStatus } }
  );

  if (result.matchedCount === 0) {
    const freshEvent = await getOwnedEvent(event._id, organizationId);
    throw new AppError(409, `Cannot ${actionName} when status is ${freshEvent.status}`);
  }

  return getOwnedEvent(event._id, organizationId);
}

export async function publishEvent(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status !== EVENT_STATUS.DRAFT) {
    throw new AppError(409, `Cannot publish when status is ${event.status}`);
  }

  const problems = getPublishProblems(event);
  if (Object.keys(problems).length > 0) {
    throw new AppError(400, "This event is not ready to publish yet", problems);
  }

  return changeStatus(event, organizationId, EVENT_STATUS.DRAFT, EVENT_STATUS.PUBLISHED, "publish");
}

// not allowed after registrations, their links would break
export async function unpublishEvent(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.registeredCount > 0) {
    throw new AppError(
      409,
      "This event has registrations, so it cannot be unpublished. Close registrations to stop new signups, or cancel the event."
    );
  }

  return changeStatus(event, organizationId, EVENT_STATUS.PUBLISHED, EVENT_STATUS.DRAFT, "unpublish");
}

async function setRegistrationsClosed(eventId, organizationId, isClosed, actionName) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status !== EVENT_STATUS.PUBLISHED) {
    throw new AppError(409, `Cannot ${actionName} when status is ${event.status}`);
  }

  const result = await Event.updateOne(
    { _id: event._id, organizationId: organizationId, status: EVENT_STATUS.PUBLISHED },
    { $set: { registrationsClosed: isClosed } }
  );

  if (result.matchedCount === 0) {
    const freshEvent = await getOwnedEvent(event._id, organizationId);
    throw new AppError(409, `Cannot ${actionName} when status is ${freshEvent.status}`);
  }

  return getOwnedEvent(event._id, organizationId);
}

export async function closeRegistrations(eventId, organizationId) {
  return setRegistrationsClosed(eventId, organizationId, true, "close registrations");
}

export async function reopenRegistrations(eventId, organizationId) {
  return setRegistrationsClosed(eventId, organizationId, false, "reopen registrations");
}

export async function cancelEvent(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError(409, "This event is already cancelled");
  }

  const result = await Event.updateOne(
    {
      _id: event._id,
      organizationId: organizationId,
      status: { $in: [EVENT_STATUS.DRAFT, EVENT_STATUS.PUBLISHED] },
    },
    { $set: { status: EVENT_STATUS.CANCELLED } }
  );

  if (result.matchedCount === 0) {
    throw new AppError(409, "This event is already cancelled");
  }

  return getOwnedEvent(event._id, organizationId);
}

// cannot delete an event with registrations or a published one
export async function deleteEvent(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.PUBLISHED) {
    throw new AppError(
      409,
      "This event is published. Unpublish or cancel it before deleting."
    );
  }

  const result = await Event.deleteOne({
    _id: eventId,
    organizationId: organizationId,
    registeredCount: 0,
  });

  if (result.deletedCount === 0) {
    throw new AppError(409, "This event has registrations, so it cannot be deleted. Cancel it instead.");
  }
}

export async function getEventPreview(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  await event.populate("organizationId", "name logoUrl");

  return {
    event: toPublicEvent(event),
    registration: getRegistrationStatus(event, new Date()),
  };
}

export async function getEventStats(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  const byCategory = [];
  for (const ticket of event.ticketCategories) {
    byCategory.push({
      id: ticket._id.toString(),
      name: ticket.name,
      quantity: ticket.quantity,
      soldCount: ticket.soldCount,
      remaining: getTicketRemaining(event, ticket),
    });
  }

  return {
    totalRegistrations: event.registeredCount,
    maxRegistrations: event.maxRegistrations,
    seatsRemaining: getEventRemaining(event),
    byCategory: byCategory,
  };
}
