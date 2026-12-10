// The organization's dashboard numbers (PDF Module 2, SPEC §3 Dashboard).
// Every query filters by organizationId, so an organization only sees its own data.

import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { EVENT_STATUS } from "@app/shared";

const RECENT_REGISTRATIONS_LIMIT = 5;

// The three numbers at the top of the dashboard.
// We count straight from the database, so the numbers always match it.
async function getCounts(organizationId) {
  const now = new Date();

  // We run the three counts at the same time, so the page loads faster.
  const [totalEvents, activeEvents, totalRegistrations] = await Promise.all([
    // Every event the organization created, also drafts and cancelled ones.
    Event.countDocuments({ organizationId: organizationId }),
    // "Active" = published and not ended yet (A5).
    Event.countDocuments({
      organizationId: organizationId,
      status: EVENT_STATUS.PUBLISHED,
      endAt: { $gte: now },
    }),
    Registration.countDocuments({ organizationId: organizationId }),
  ]);

  return { totalEvents, activeEvents, totalRegistrations };
}

// The latest registrations across all events, newest first, with the event's name.
async function getRecentRegistrations(organizationId) {
  const registrations = await Registration.find({ organizationId: organizationId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(RECENT_REGISTRATIONS_LIMIT)
    .select("registrationCode name email ticketCategoryName eventId createdAt")
    .lean();

  // We load the event names in one query, not one query per registration.
  const eventIds = registrations.map((registration) => registration.eventId);
  const events = await Event.find({ _id: { $in: eventIds }, organizationId: organizationId })
    .select("name")
    .lean();

  const eventNames = new Map();
  for (const event of events) {
    eventNames.set(String(event._id), event.name);
  }

  return registrations.map((registration) => {
    const eventId = String(registration.eventId);
    return {
      registrationCode: registration.registrationCode,
      name: registration.name,
      email: registration.email,
      ticketCategoryName: registration.ticketCategoryName,
      eventId: eventId,
      eventName: eventNames.get(eventId) || "Deleted event",
      createdAt: registration.createdAt,
    };
  });
}

// GET /api/dashboard. The upcoming and past event lists come from GET /api/events,
// which the dashboard already loads, so we do not send them twice.
export async function getDashboard(organizationId) {
  const [counts, recentRegistrations] = await Promise.all([
    getCounts(organizationId),
    getRecentRegistrations(organizationId),
  ]);

  return { counts, recentRegistrations };
}
