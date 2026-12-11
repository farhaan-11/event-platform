
import mongoose from "mongoose";
import { CLOSED_REASONS, EVENT_STATUS, cleanPhone, validateAnswers } from "@app/shared";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { AppError } from "../utils/AppError.js";
import { getRegistrationStatus } from "../utils/registrationStatus.js";
import { createRegistrationCode } from "../utils/registrationCode.js";
import { buildCsv } from "../utils/csv.js";
import { buildExcelFile } from "../utils/excel.js";
import { findVisibleEventBySlug } from "./public.service.js";
import { getOwnedEvent } from "./event.service.js";
import { sendEmail } from "../utils/emailService.js";
import { confirmationEmail } from "../utils/emailTemplates.js";

const DUPLICATE_KEY_CODE = 11000;
const MAX_CODE_TRIES = 3;

const DUPLICATE_EMAIL_MESSAGE = "This email is already registered for this event";
const SOLD_OUT_MESSAGE = "Sorry, the seats for this ticket just ran out. Please choose another ticket.";

function getClosedMessage(reason) {
  if (reason === CLOSED_REASONS.CANCELLED) {
    return "This event has been cancelled";
  }
  if (reason === CLOSED_REASONS.CLOSED) {
    return "Registrations for this event are closed";
  }
  if (reason === CLOSED_REASONS.NOT_STARTED) {
    return "Registration has not opened yet";
  }
  if (reason === CLOSED_REASONS.ENDED) {
    return "Registration for this event has ended";
  }
  if (reason === CLOSED_REASONS.SOLD_OUT) {
    return "This event is sold out";
  }
  return "Registration is not open";
}

function checkRegistrationOpen(event) {
  const registration = getRegistrationStatus(event, new Date());
  if (!registration.open) {
    throw new AppError(409, getClosedMessage(registration.reason));
  }
}

function findTicket(event, ticketCategoryId) {
  for (const ticket of event.ticketCategories) {
    if (String(ticket._id) === ticketCategoryId) {
      return ticket;
    }
  }
  throw new AppError(400, "Please fix the highlighted fields", {
    ticketCategoryId: "Please choose a ticket from this event",
  });
}

function checkAnswers(event, answers) {
  const result = validateAnswers(event.formFields, answers);

  if (Object.keys(result.errors).length > 0) {
    throw new AppError(400, "Please fix the highlighted fields", result.errors);
  }
  return result.values;
}

function getAnswerByKey(event, values, key) {
  for (const field of event.formFields) {
    if (field.key === key) {
      const value = values[String(field._id)];
      if (value === undefined) {
        return "";
      }
      return value;
    }
  }
  return "";
}

function buildAnswerList(event, values) {
  const answerList = [];

  for (const field of event.formFields) {
    const fieldId = String(field._id);
    if (values[fieldId] === undefined) {
      continue;
    }
    answerList.push({
      fieldId: fieldId,
      label: field.label,
      type: field.type,
      value: values[fieldId],
    });
  }

  return answerList;
}

// one update books the seat, no double booking
async function bookSeat(eventId, ticketId) {
  const eventHasRoom = { $lt: ["$registeredCount", "$maxRegistrations"] };

  const ticketsWithRoom = {
    $filter: {
      input: "$ticketCategories",
      as: "ticket",
      cond: {
        $and: [{ $eq: ["$$ticket._id", ticketId] }, { $lt: ["$$ticket.soldCount", "$$ticket.quantity"] }],
      },
    },
  };
  const ticketHasRoom = { $gt: [{ $size: ticketsWithRoom }, 0] };

  const result = await Event.updateOne(
    {
      _id: eventId,
      status: EVENT_STATUS.PUBLISHED,
      registrationsClosed: false,
      $expr: { $and: [eventHasRoom, ticketHasRoom] },
    },
    {
      $inc: { registeredCount: 1, "ticketCategories.$[chosen].soldCount": 1 },
    },
    { arrayFilters: [{ "chosen._id": ticketId }] }
  );

  return result.modifiedCount === 1;
}

async function throwBookingMissReason(eventId) {
  const freshEvent = await Event.findById(eventId);
  if (freshEvent) {
    const status = getRegistrationStatus(freshEvent, new Date());
    if (!status.open) {
      throw new AppError(409, getClosedMessage(status.reason));
    }
  }
  throw new AppError(409, SOLD_OUT_MESSAGE);
}

// save failed, give the seat back
async function releaseSeat(eventId, ticketId) {
  try {
    await Event.updateOne(
      { _id: eventId },
      { $inc: { registeredCount: -1, "ticketCategories.$[chosen].soldCount": -1 } },
      { arrayFilters: [{ "chosen._id": ticketId }] }
    );
  } catch (error) {
    console.error("Could not give the seat back", { eventId, ticketId, error });
  }
}

function isDuplicateError(error, fieldName) {
  if (error.code !== DUPLICATE_KEY_CODE) {
    return false;
  }
  if (!error.keyPattern) {
    return false;
  }
  return Boolean(error.keyPattern[fieldName]);
}

// retry with a new code if it already exists
async function saveWithNewCode(registrationData) {
  for (let attempt = 1; attempt <= MAX_CODE_TRIES; attempt++) {
    try {
      const registration = await Registration.create({
        ...registrationData,
        registrationCode: createRegistrationCode(),
      });
      return registration;
    } catch (error) {
      if (!isDuplicateError(error, "registrationCode")) {
        throw error;
      }
    }
  }
  throw new AppError(500, "Could not create a registration code. Please try again.");
}

export async function getConfirmation(slug, code) {
  const event = await findVisibleEventBySlug(slug);

  const cleanCode = String(code).toUpperCase();

  const registration = await Registration.findOne({
    eventId: event._id,
    registrationCode: cleanCode,
  });
  if (!registration) {
    throw new AppError(404, "Registration not found");
  }

  const isOffline = event.mode === "offline";
  return {
    registrationCode: registration.registrationCode,
    name: registration.name,
    ticketCategoryName: registration.ticketCategoryName,
    createdAt: registration.createdAt,
    event: {
      name: event.name,
      slug: event.slug,
      status: event.status,
      startAt: event.startAt,
      endAt: event.endAt,
      mode: event.mode,
      venue: isOffline ? event.venue : undefined,
      onlineUrl: isOffline ? undefined : event.onlineUrl,
    },
  };
}

export async function registerForEvent(slug, submitData) {
  const event = await findVisibleEventBySlug(slug);
  checkRegistrationOpen(event);

  const ticket = findTicket(event, submitData.ticketCategoryId);
  const values = checkAnswers(event, submitData.answers);
  const email = getAnswerByKey(event, values, "email");

  const alreadyRegistered = await Registration.exists({ eventId: event._id, email: email });
  if (alreadyRegistered) {
    throw new AppError(409, DUPLICATE_EMAIL_MESSAGE);
  }

  const ticketId = new mongoose.Types.ObjectId(String(ticket._id));
  const isBooked = await bookSeat(event._id, ticketId);
  if (!isBooked) {
    await throwBookingMissReason(event._id);
  }

  let registration;
  try {
    registration = await saveWithNewCode({
      eventId: event._id,
      organizationId: event.organizationId._id,
      ticketCategoryId: ticketId,
      ticketCategoryName: ticket.name,
      name: getAnswerByKey(event, values, "name"),
      email: email,
      phone: getAnswerByKey(event, values, "phone"),
      answers: buildAnswerList(event, values),
    });
  } catch (error) {
    await releaseSeat(event._id, ticketId);

    // unique index stops a double click
    if (isDuplicateError(error, "email")) {
      throw new AppError(409, DUPLICATE_EMAIL_MESSAGE);
    }
    throw error;
  }

  // email runs in background, a failure is only logged
  sendConfirmationEmail(registration, event);

  return { registrationCode: registration.registrationCode };
}

async function sendConfirmationEmail(registration, event) {
  try {
    if (!registration.email) {
      return;
    }
    const { subject, html } = confirmationEmail({
      registration: registration,
      event: event,
      organization: event.organizationId,
    });
    await sendEmail({ to: registration.email, subject: subject, html: html });
  } catch (error) {
    console.error("Confirmation email failed:", error.message || error);
  }
}

// IST is UTC + 5:30, no daylight saving
const IST_OFFSET = "+05:30";

function getIstDayStart(dateText) {
  return new Date(`${dateText}T00:00:00.000${IST_OFFSET}`);
}

function getIstDayEnd(dateText) {
  return new Date(`${dateText}T23:59:59.999${IST_OFFSET}`);
}

// escape special characters in the search text
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchConditions(search) {
  const nameOrEmailPattern = new RegExp(escapeRegex(search), "i");
  const conditions = [{ name: nameOrEmailPattern }, { email: nameOrEmailPattern }];

  const phoneSearch = cleanPhone(search);
  if (phoneSearch.length > 0) {
    conditions.push({ phone: new RegExp(escapeRegex(phoneSearch), "i") });
  }

  const digitsOnly = search.replace(/\D/g, "");
  if (digitsOnly.length > 0 && digitsOnly !== phoneSearch) {
    conditions.push({ phone: new RegExp(digitsOnly) });
  }
  if (digitsOnly.length > 10) {
    conditions.push({ phone: new RegExp(digitsOnly.slice(-10)) });
  }

  return conditions;
}

export function buildRegistrationFilter(event, query) {
  const filter = { eventId: event._id, organizationId: event.organizationId };

  if (query.search) {
    filter.$or = buildSearchConditions(query.search);
  }

  if (query.ticketCategoryId) {
    filter.ticketCategoryId = query.ticketCategoryId;
  }

  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) {
      filter.createdAt.$gte = getIstDayStart(query.from);
    }
    if (query.to) {
      filter.createdAt.$lte = getIstDayEnd(query.to);
    }
  }

  return filter;
}

function toRegistrationRow(registration) {
  return {
    id: registration._id.toString(),
    registrationCode: registration.registrationCode,
    name: registration.name,
    email: registration.email,
    phone: registration.phone,
    ticketCategoryName: registration.ticketCategoryName,
    createdAt: registration.createdAt,
  };
}

export async function listRegistrations(eventId, organizationId, query) {
  const event = await getOwnedEvent(eventId, organizationId);
  const filter = buildRegistrationFilter(event, query);
  const skipCount = (query.page - 1) * query.limit;

  // _id breaks ties so pages stay stable
  const pageQuery = Registration.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip(skipCount)
    .limit(query.limit)
    .select("registrationCode name email phone ticketCategoryName createdAt")
    .lean();
  const countQuery = Registration.countDocuments(filter);

  const [registrations, total] = await Promise.all([pageQuery, countQuery]);

  const items = [];
  for (const registration of registrations) {
    items.push(toRegistrationRow(registration));
  }

  return { items: items, page: query.page, limit: query.limit, total: total };
}

function throwRegistrationNotFound() {
  throw new AppError(404, "Registration not found");
}

export async function getRegistrationDetail(eventId, organizationId, registrationId) {
  const event = await getOwnedEvent(eventId, organizationId);

  if (!mongoose.isValidObjectId(registrationId)) {
    throwRegistrationNotFound();
  }

  const registration = await Registration.findOne({
    _id: registrationId,
    eventId: event._id,
    organizationId: event.organizationId,
  }).lean();

  if (!registration) {
    throwRegistrationNotFound();
  }

  const detail = toRegistrationRow(registration);
  detail.ticketCategoryId = registration.ticketCategoryId.toString();
  detail.answers = registration.answers;
  return detail;
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function formatIstDateTime(date) {
  const istDate = new Date(date.getTime() + IST_OFFSET_MS);
  const isoText = istDate.toISOString();
  return `${isoText.slice(0, 10)} ${isoText.slice(11, 16)}`;
}

function buildQuestionColumns(formFields, registrations) {
  const columns = [];
  const knownFieldIds = new Set();

  for (const field of formFields) {
    const fieldId = field._id.toString();
    columns.push({ fieldId: fieldId, header: field.label });
    knownFieldIds.add(fieldId);
  }

  for (const registration of registrations) {
    for (const answer of registration.answers || []) {
      if (!knownFieldIds.has(answer.fieldId)) {
        columns.push({ fieldId: answer.fieldId, header: `${answer.label} (removed)` });
        knownFieldIds.add(answer.fieldId);
      }
    }
  }

  return columns;
}

function buildCsvRow(registration, questionColumns) {
  const answerByFieldId = new Map();
  for (const answer of registration.answers || []) {
    answerByFieldId.set(answer.fieldId, answer.value);
  }

  const row = [
    registration.registrationCode,
    formatIstDateTime(registration.createdAt),
    registration.ticketCategoryName,
  ];
  for (const column of questionColumns) {
    row.push(answerByFieldId.get(column.fieldId));
  }
  return row;
}

async function buildExportRows(eventId, organizationId, query) {
  const event = await getOwnedEvent(eventId, organizationId);
  const filter = buildRegistrationFilter(event, query);

  const registrations = await Registration.find(filter).sort({ createdAt: -1, _id: -1 }).lean();

  const questionColumns = buildQuestionColumns(event.formFields, registrations);

  const headerRow = ["Registration Code", "Registered At (IST)", "Ticket"];
  for (const column of questionColumns) {
    headerRow.push(column.header);
  }

  const rows = [headerRow];
  for (const registration of registrations) {
    rows.push(buildCsvRow(registration, questionColumns));
  }

  return { event, rows };
}

export async function exportRegistrationsCsv(eventId, organizationId, query) {
  const { event, rows } = await buildExportRows(eventId, organizationId, query);

  return {
    fileName: `${event.slug}-participants.csv`,
    csvText: buildCsv(rows),
  };
}

export async function exportRegistrationsExcel(eventId, organizationId, query) {
  const { event, rows } = await buildExportRows(eventId, organizationId, query);

  return {
    fileName: `${event.slug}-participants.xlsx`,
    excelBuffer: await buildExcelFile(rows),
  };
}
