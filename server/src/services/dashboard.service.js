
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { EVENT_STATUS } from "@app/shared";

const RECENT_REGISTRATIONS_LIMIT = 5;

async function getCounts(organizationId) {
  const now = new Date();

  const [totalEvents, activeEvents, totalRegistrations] = await Promise.all([
    Event.countDocuments({ organizationId: organizationId }),
    Event.countDocuments({
      organizationId: organizationId,
      status: EVENT_STATUS.PUBLISHED,
      endAt: { $gte: now },
    }),
    Registration.countDocuments({ organizationId: organizationId }),
  ]);

  return { totalEvents, activeEvents, totalRegistrations };
}

async function getRecentRegistrations(organizationId) {
  const registrations = await Registration.find({ organizationId: organizationId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(RECENT_REGISTRATIONS_LIMIT)
    .select("registrationCode name email ticketCategoryName eventId createdAt")
    .lean();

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

export async function getDashboard(organizationId) {
  const [counts, recentRegistrations] = await Promise.all([
    getCounts(organizationId),
    getRecentRegistrations(organizationId),
  ]);

  return { counts, recentRegistrations };
}
