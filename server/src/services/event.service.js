// Business logic for an organization's own events (SPEC §3 Events).
// Every query here filters by organizationId, so one org can never touch another org's event (D10).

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

// MongoDB's error code when a unique index stops a duplicate.
const DUPLICATE_KEY_CODE = 11000;
const MAX_CREATE_TRIES = 3;

function throwEventNotFound() {
  throw new AppError(404, "Event not found");
}

// Finds one event of this organization. Someone else's event gives 404, not 403,
// so nobody can find out which event ids exist.
export async function getOwnedEvent(eventId, organizationId) {
  // A broken id like "abc" would make Mongoose throw, and the user would get a 500.
  if (!mongoose.isValidObjectId(eventId)) {
    throwEventNotFound();
  }

  const event = await Event.findOne({ _id: eventId, organizationId: organizationId });
  if (!event) {
    throwEventNotFound();
  }

  return event;
}

// The short version of an event that the event list needs (SPEC §3 EventSummary).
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

// All events of this organization, newest start date first.
export async function listEvents(organizationId) {
  const events = await Event.find({ organizationId: organizationId })
    .select("name slug status startAt endAt registeredCount maxRegistrations bannerUrl mode venue.city")
    .sort({ startAt: -1 });

  return events.map(toEventSummary);
}

// Gives "techfest" if it is free, else "techfest-2", "techfest-3" …
async function findFreeSlug(name) {
  const baseSlug = slugify(name);

  // One query finds every slug that looks like "techfest" or "techfest-<number>".
  // baseSlug has only a-z, 0-9 and "-", so it is safe inside a regex.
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

// details is already checked and cleaned by eventDetailsSchema.
export async function createEvent(organizationId, details) {
  // Two events with the same name created at the same moment can pick the same slug.
  // The unique index stops the second one, and we try again with a fresh slug.
  for (let attempt = 1; attempt <= MAX_CREATE_TRIES; attempt++) {
    const slug = await findFreeSlug(details.name);

    try {
      // We list each field by name, so nothing else from the request can reach the DB.
      // status, counters and tickets start from the model defaults.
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
      // The slug was taken in the meantime. The loop tries again.
    }
  }

  throw new AppError(409, "Could not create the event right now, please try again");
}

// Step 1 can only change the event dates, so only the "registration ends before
// the event ends" check can break here. We show it on endAt, the field on this form.
function checkPublishedEventDates(event) {
  const problems = getPublishProblems(event);

  if (problems.registrationEndAt) {
    throw new AppError(400, "Please fix the highlighted fields", {
      endAt: "Registration closes after this time. Change the registration end in Step 4 first.",
    });
  }
}

// changes is already checked by eventUpdateSchema: only Step 1 fields, all optional.
export async function updateEvent(eventId, organizationId, changes) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError(409, "A cancelled event cannot be edited");
  }

  // An old event can still be edited, but moving its start into the past is not allowed.
  const isStartChanged = changes.startAt && new Date(changes.startAt).getTime() !== event.startAt.getTime();
  if (isStartChanged && isStartInPast(changes.startAt)) {
    throw new AppError(400, "Please fix the highlighted fields", { startAt: START_IN_PAST_MESSAGE });
  }

  // If the organizer flips the mode, clear the stale fields of the other mode,
  // so an offline event never keeps an old online link in the DB and vice versa.
  if (changes.mode && changes.mode !== event.mode) {
    if (changes.mode === "online") {
      event.venue = undefined;
    } else {
      event.onlineUrl = "";
    }
  }

  // We copy only the fields that were sent. save() then writes only the changed fields,
  // and the model checks the whole event again (e.g. a new startAt against the old endAt).
  event.set(changes);

  // A published event must stay valid (D18). Moving the event end before the
  // registration end would leave registration open after the event is over.
  if (event.status === EVENT_STATUS.PUBLISHED) {
    checkPublishedEventDates(event);
  }

  await event.save();

  return event;
}

// landingPage is already checked by landingPageSchema. We replace the whole page,
// so the section order the organizer chose is kept exactly (D21).
export async function updateLandingPage(eventId, organizationId, landingPage) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError(409, "A cancelled event cannot be edited");
  }

  event.landingPage = landingPage;
  await event.save();

  return event.landingPage;
}

// Builds the field we save for one sent field.
// savedField is the matching field already in the event, or undefined for a new field.
function buildFormField(sentField, savedField) {
  // Full Name and Email are locked (A2): we keep the saved copy, whatever was sent.
  if (savedField && savedField.isSystem) {
    return savedField;
  }

  // A new field. Only the server sets key and isSystem.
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

  // A field with a key (Phone) keeps its type, because registrations copy
  // the phone number from it. The organizer can still rename or remove it.
  let type = sentField.type;
  if (savedField.key) {
    type = savedField.type;
  }

  // Only dropdown, radio and checkbox keep options. Any other type saves none.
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

// formFields is already checked by formFieldsSchema. We replace the whole list,
// so the order the organizer chose is kept, but saved fields keep their _id (D6).
export async function updateFormFields(eventId, organizationId, sentFields) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError(409, "A cancelled event cannot be edited");
  }

  // We look up saved fields by id. usedIds stops one id from being used twice.
  const savedFieldsById = new Map();
  for (const savedField of event.formFields) {
    savedFieldsById.set(String(savedField._id), savedField);
  }
  const usedIds = new Set();

  const newFields = [];
  for (const sentField of sentFields) {
    // Saved ids are lowercase text, so we lowercase the sent id before the lookup.
    const sentId = String(sentField._id || "").toLowerCase();
    let savedField = savedFieldsById.get(sentId);
    // An unknown id, or an id sent twice, is treated as a new field.
    if (savedField && usedIds.has(sentId)) {
      savedField = undefined;
    }
    if (savedField) {
      usedIds.add(sentId);
    }
    newFields.push(buildFormField(sentField, savedField));
  }

  // We stop here if Full Name or Email is missing from the new list.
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

// How many times we re-read and try again when a registration comes in during a ticket save.
const MAX_TICKET_SAVE_TRIES = 3;

// Builds the new ticket list from the sent one, with the D7 rules.
// Existing categories keep their _id and their soldCount from the database.
// Returns { categories, fieldErrors }. fieldErrors is empty when everything is fine.
function buildTicketCategories(savedCategories, sentCategories) {
  const savedById = new Map();
  for (const savedCategory of savedCategories) {
    savedById.set(String(savedCategory._id), savedCategory);
  }

  const fieldErrors = {};
  const keptIds = new Set();
  const categories = [];

  sentCategories.forEach((sentCategory, index) => {
    // Saved ids are lowercase text, so we lowercase the sent id before the lookup.
    // Without this, a client that sends uppercase hex would be treated as a new
    // category and its soldCount would silently reset to 0.
    const sentId = sentCategory._id ? String(sentCategory._id).toLowerCase() : "";
    let savedCategory = savedById.get(sentId);
    // An unknown id, or an id sent twice, is treated as a new category.
    if (savedCategory && keptIds.has(sentId)) {
      savedCategory = undefined;
    }

    // A new category starts with no seats sold.
    if (!savedCategory) {
      categories.push({ name: sentCategory.name, quantity: sentCategory.quantity, soldCount: 0 });
      return;
    }

    keptIds.add(sentId);

    // We cannot have fewer seats than people who already registered.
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

  // A category with registrations cannot be removed: those people hold its tickets.
  for (const savedCategory of savedCategories) {
    const isRemoved = !keptIds.has(String(savedCategory._id));
    if (isRemoved && savedCategory.soldCount > 0) {
      fieldErrors.ticketCategories = `"${savedCategory.name}" has registrations, so it cannot be removed`;
    }
  }

  return { categories, fieldErrors };
}

// Empty means "the total of all ticket seats" (D7).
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

// Checks every rule for one try. Returns the fields to $set, or throws a 400.
function buildTicketUpdate(event, ticketData) {
  const built = buildTicketCategories(event.ticketCategories, ticketData.ticketCategories);
  const fieldErrors = built.fieldErrors;

  const maxRegistrations = chooseMaxRegistrations(ticketData.maxRegistrations, built.categories);
  if (maxRegistrations < event.registeredCount) {
    fieldErrors.maxRegistrations =
      `${event.registeredCount} people already registered, so the limit cannot be below ${event.registeredCount}`;
  }

  // Registration must close before the event is over.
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

// ticketData is already checked by ticketsSchema.
// Race safety: a registration can come in while we save. So we write only if
// registeredCount is still the value we read. If not, we read again and retry.
export async function updateTickets(eventId, organizationId, ticketData) {
  for (let attempt = 1; attempt <= MAX_TICKET_SAVE_TRIES; attempt++) {
    const event = await getOwnedEvent(eventId, organizationId);

    if (event.status === EVENT_STATUS.CANCELLED) {
      throw new AppError(409, "A cancelled event cannot be edited");
    }

    const changes = buildTicketUpdate(event, ticketData);

    // Every registration adds 1 to registeredCount. If it is unchanged, no soldCount changed either,
    // so the soldCount values we copied are still right.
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
    // Someone registered (or the event changed) meanwhile. The loop reads it again.
  }

  throw new AppError(409, "Many people are registering right now. Please try saving again.");
}

// The publish checks (D18). Returns { field: message } for every problem,
// so the organizer sees the whole list at once. An empty object means "ready".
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

  // We compare the dates only when both are set.
  if (hasStart && hasEnd && event.registrationStartAt >= event.registrationEndAt) {
    problems.registrationEndAt = "Registration must close after it opens (Step 4)";
  }

  if (hasEnd && event.registrationEndAt > event.endAt) {
    problems.registrationEndAt = "Registration must close before the event ends (Step 4)";
  }

  return problems;
}

// Moves the event from oldStatus to newStatus in one conditional update.
// If two clicks race, only the first one matches; the second gets a 409.
async function changeStatus(event, organizationId, oldStatus, newStatus, actionName) {
  if (event.status !== oldStatus) {
    throw new AppError(409, `Cannot ${actionName} when status is ${event.status}`);
  }

  const result = await Event.updateOne(
    { _id: event._id, organizationId: organizationId, status: oldStatus },
    { $set: { status: newStatus } }
  );

  if (result.matchedCount === 0) {
    // The status changed between our read and our write (e.g. a second tab).
    const freshEvent = await getOwnedEvent(event._id, organizationId);
    throw new AppError(409, `Cannot ${actionName} when status is ${freshEvent.status}`);
  }

  return getOwnedEvent(event._id, organizationId);
}

// draft → published, only if every publish check passes.
export async function publishEvent(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  // We check the status first, so a cancelled event says "cancelled", not "add tickets".
  if (event.status !== EVENT_STATUS.DRAFT) {
    throw new AppError(409, `Cannot publish when status is ${event.status}`);
  }

  const problems = getPublishProblems(event);
  if (Object.keys(problems).length > 0) {
    throw new AppError(400, "This event is not ready to publish yet", problems);
  }

  return changeStatus(event, organizationId, EVENT_STATUS.DRAFT, EVENT_STATUS.PUBLISHED, "publish");
}

// published → draft. The public page then returns 404 (DESIGN §3).
// We refuse an unpublish when people have already registered: their confirmation
// link reads the event by its public slug, so making the event a draft again
// would break every "View your confirmation" link already sent by email.
// The organizer can close registrations to stop new signups instead.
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

// Opens or closes registrations of a published event (DESIGN §3).
// The status check and the write happen in one step, so a cancel or unpublish
// in another tab at the same moment cannot be overwritten.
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

// The public page then says "Registrations are closed". Nobody can register.
export async function closeRegistrations(eventId, organizationId) {
  return setRegistrationsClosed(eventId, organizationId, true, "close registrations");
}

export async function reopenRegistrations(eventId, organizationId) {
  return setRegistrationsClosed(eventId, organizationId, false, "reopen registrations");
}

// draft or published → cancelled. This is final: a cancelled event is read-only (A4).
// Old registrations stay, so the organizer can still see and export them.
export async function cancelEvent(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError(409, "This event is already cancelled");
  }

  // We write only if the status is still draft or published, so two clicks cannot race.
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

// An event with registrations cannot be deleted, only cancelled (A3).
// A published event also cannot be deleted: its public URL is already live, and
// deleting it would turn any shared link into a 404. The organizer must
// unpublish it (back to draft) or cancel it first.
export async function deleteEvent(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.PUBLISHED) {
    throw new AppError(
      409,
      "This event is published. Unpublish or cancel it before deleting."
    );
  }

  // The "registeredCount: 0" check and the delete happen in one step,
  // so a registration that arrives at this moment cannot be lost.
  const result = await Event.deleteOne({
    _id: eventId,
    organizationId: organizationId,
    registeredCount: 0,
  });

  if (result.deletedCount === 0) {
    throw new AppError(409, "This event has registrations, so it cannot be deleted. Cancel it instead.");
  }
}

// The organizer's preview (SPEC §3 GET /:id/preview). It works for drafts too, but only
// for the owner. We send the same shape as the public page, so the preview matches it (D20).
export async function getEventPreview(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  // The public page shows the organization's name and logo, so we load them the same way.
  await event.populate("organizationId", "name logoUrl");

  return {
    event: toPublicEvent(event),
    registration: getRegistrationStatus(event, new Date()),
  };
}

// Per-event numbers for the manage page (PDF M9, SPEC §3 GET /:id/stats).
// We read the counters on the event: only seat booking and its rollback change them,
// so they always match the registrations and we need no extra counting query.
export async function getEventStats(eventId, organizationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  const byCategory = [];
  for (const ticket of event.ticketCategories) {
    byCategory.push({
      id: ticket._id.toString(),
      name: ticket.name,
      quantity: ticket.quantity,
      soldCount: ticket.soldCount,
      // Seats that can really still be sold: never more than the event has left.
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
