// Business logic for an organization's own events (SPEC §3 Events).
// Every query here filters by organizationId, so one org can never touch another org's event (D10).

import mongoose from "mongoose";
import { EVENT_STATUS } from "@app/shared";
import Event from "../models/Event.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";
import { defaultFormFields, defaultLandingPage } from "../utils/eventDefaults.js";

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
  };
}

// All events of this organization, newest start date first.
export async function listEvents(organizationId) {
  const events = await Event.find({ organizationId: organizationId })
    .select("name slug status startAt endAt registeredCount maxRegistrations")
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

// changes is already checked by eventUpdateSchema: only Step 1 fields, all optional.
export async function updateEvent(eventId, organizationId, changes) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (event.status === EVENT_STATUS.CANCELLED) {
    throw new AppError(409, "A cancelled event cannot be edited");
  }

  // We copy only the fields that were sent. save() then writes only the changed fields,
  // and the model checks the whole event again (e.g. a new startAt against the old endAt).
  event.set(changes);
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

// An event with registrations cannot be deleted, only cancelled (A3).
export async function deleteEvent(eventId, organizationId) {
  await getOwnedEvent(eventId, organizationId);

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
