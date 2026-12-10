// Business logic for registrations (DESIGN §4, SPEC §3 Public POST /register).
// The steps run in a fixed order: check open → check answers → duplicate check
// → book a seat → save → give the seat back if the save fails.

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

// The message a visitor sees when registration is not open (DESIGN §3 reasons).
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

// We stop here if registration is closed for any reason.
function checkRegistrationOpen(event) {
  const registration = getRegistrationStatus(event, new Date());
  if (!registration.open) {
    throw new AppError(409, getClosedMessage(registration.reason));
  }
}

// The chosen ticket must belong to this event.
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

// Returns the clean answers, or throws a 400 with errors keyed by field id.
function checkAnswers(event, answers) {
  const result = validateAnswers(event.formFields, answers);

  if (Object.keys(result.errors).length > 0) {
    throw new AppError(400, "Please fix the highlighted fields", result.errors);
  }
  return result.values;
}

// The answer of the field with this key ("name", "email" or "phone"), or "" if there is none.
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

// Each answer keeps a copy of its label and type (D6).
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

// D3: one conditional update books the seat. The filter says "only if a seat is
// still free", and $inc adds 1 to both counters in the same step. So two people
// can never both get the last seat, and we need no transaction.
// The open-check (checkRegistrationOpen) runs just before this, so we do not
// repeat the registration window here: if we did, a window closing one
// millisecond later would surface as "sold out", which is misleading. The
// caller re-reads the event on miss to show the correct reason.
async function bookSeat(eventId, ticketId) {
  // The event still has room.
  const eventHasRoom = { $lt: ["$registeredCount", "$maxRegistrations"] };

  // The chosen ticket still has room (soldCount < quantity for that ticket).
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
      // If the organizer unpublished or closed the event between our open-check
      // and now, the booking must not go through.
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

// On a booking miss we re-read the event and find the real reason, so a visitor
// never sees "sold out" when the event was actually unpublished or closed.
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

// D4: the save failed after booking, so we give the seat back.
async function releaseSeat(eventId, ticketId) {
  try {
    await Event.updateOne(
      { _id: eventId },
      { $inc: { registeredCount: -1, "ticketCategories.$[chosen].soldCount": -1 } },
      { arrayFilters: [{ "chosen._id": ticketId }] }
    );
  } catch (error) {
    // We log it, so the wrong count can be fixed by hand. The visitor still gets the first error.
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

// Saves the registration with a new code. If the code is already taken (very rare),
// we try a new one. Any other failure goes back to the caller.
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
      // The code clashed. The loop makes a new one.
    }
  }
  throw new AppError(500, "Could not create a registration code. Please try again.");
}

// The data for the confirmation page (SPEC §3 Public). Anyone with the link can open it,
// so we never send the email, phone or answers.
export async function getConfirmation(slug, code) {
  const event = await findVisibleEventBySlug(slug);

  // Codes are always uppercase, so "reg-abc…" from a typed link still works.
  const cleanCode = String(code).toUpperCase();

  // We search inside this event only. A code from another event gives 404.
  const registration = await Registration.findOne({
    eventId: event._id,
    registrationCode: cleanCode,
  });
  if (!registration) {
    throw new AppError(404, "Registration not found");
  }

  // We send only the venue of the mode this event uses, so stale "offline venue
  // left over from an online event" (or the opposite) never leaks to the page.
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

// The whole register flow. Returns { registrationCode }.
export async function registerForEvent(slug, submitData) {
  // 1. Load the event (a draft gives 404) and check registration is open.
  const event = await findVisibleEventBySlug(slug);
  checkRegistrationOpen(event);

  // 2. Check the ticket and the answers.
  const ticket = findTicket(event, submitData.ticketCategoryId);
  const values = checkAnswers(event, submitData.answers);
  const email = getAnswerByKey(event, values, "email");

  // 3. A friendly message if this email is already registered (D5).
  const alreadyRegistered = await Registration.exists({ eventId: event._id, email: email });
  if (alreadyRegistered) {
    throw new AppError(409, DUPLICATE_EMAIL_MESSAGE);
  }

  // 4. Book the seat (D3).
  const ticketId = new mongoose.Types.ObjectId(String(ticket._id));
  const isBooked = await bookSeat(event._id, ticketId);
  if (!isBooked) {
    await throwBookingMissReason(event._id);
  }

  // 5. Save the registration. If it fails, we give the seat back (D4).
  // The try covers only the save. Once the registration is saved, the seat must stay taken.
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

    // Two clicks at the same moment can both pass step 3. The unique index stops the second.
    if (isDuplicateError(error, "email")) {
      throw new AppError(409, DUPLICATE_EMAIL_MESSAGE);
    }
    throw error;
  }

  // 6. The confirmation email (D9). We do not wait for it, so a slow mail provider
  // never makes the visitor wait. Any failure is only logged.
  sendConfirmationEmail(registration, event);

  return { registrationCode: registration.registrationCode };
}

// Builds and sends the confirmation mail. It never throws, so it cannot undo a saved registration.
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

// ---------------------------------------------------------------------------
// Organizer side: the participant list and one participant's details (SPEC §3 Registrations).
// Every query starts from getOwnedEvent, so another org's event gives 404.

// India has no daylight saving, so IST is always UTC + 5:30.
const IST_OFFSET = "+05:30";

// "2026-12-10" → 10 Dec 00:00 in India (= 9 Dec 18:30 UTC).
function getIstDayStart(dateText) {
  return new Date(`${dateText}T00:00:00.000${IST_OFFSET}`);
}

// "2026-12-10" → 10 Dec 23:59:59.999 in India.
function getIstDayEnd(dateText) {
  return new Date(`${dateText}T23:59:59.999${IST_OFFSET}`);
}

// We put a backslash before characters like . ( * so a search for "a.b" finds the
// text "a.b" and is not read as a regex pattern.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// The search box matches name OR email OR phone ("contains", any case).
function buildSearchConditions(search) {
  const nameOrEmailPattern = new RegExp(escapeRegex(search), "i");
  const conditions = [{ name: nameOrEmailPattern }, { email: nameOrEmailPattern }];

  // Phones are saved without spaces and dashes, so we clean the search the same way.
  // Example: "98765 43210" still finds "9876543210".
  const phoneSearch = cleanPhone(search);
  if (phoneSearch.length > 0) {
    conditions.push({ phone: new RegExp(escapeRegex(phoneSearch), "i") });
  }

  // A pasted number like "+91 (98765) 43210" has extra symbols or a country code.
  // We also search the digits only, and the last 10 digits (the number without +91).
  const digitsOnly = search.replace(/\D/g, "");
  if (digitsOnly.length > 0 && digitsOnly !== phoneSearch) {
    conditions.push({ phone: new RegExp(digitsOnly) });
  }
  if (digitsOnly.length > 10) {
    conditions.push({ phone: new RegExp(digitsOnly.slice(-10)) });
  }

  return conditions;
}

// Turns the checked query (search, ticket, dates) into a MongoDB filter.
// The CSV export (C8.3) uses this same filter, so the list and the file always match.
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

// One row of the participant table (SPEC §3).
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

// One page of participants, newest first → { items, page, limit, total }.
export async function listRegistrations(eventId, organizationId, query) {
  const event = await getOwnedEvent(eventId, organizationId);
  const filter = buildRegistrationFilter(event, query);
  const skipCount = (query.page - 1) * query.limit;

  // _id breaks ties, so two registrations in the same millisecond never swap pages.
  const pageQuery = Registration.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip(skipCount)
    .limit(query.limit)
    .select("registrationCode name email phone ticketCategoryName createdAt")
    .lean();
  const countQuery = Registration.countDocuments(filter);

  // The two queries do not need each other, so we run them at the same time (one wait, not two).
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

// One participant with all their answers. It must belong to this event AND this org.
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
  // Each answer keeps the label and type it had when the person registered (D6).
  detail.answers = registration.answers;
  return detail;
}

// ---------------------------------------------------------------------------
// CSV export (SPEC §3 GET /export.csv): the same filters as the list, but every row.

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

// 2026-12-09T19:37:14Z → "2026-12-10 01:07" (India time). This shape sorts correctly
// in a spreadsheet, and the file does not depend on the computer's time zone.
function formatIstDateTime(date) {
  const istDate = new Date(date.getTime() + IST_OFFSET_MS);
  const isoText = istDate.toISOString();
  return `${isoText.slice(0, 10)} ${isoText.slice(11, 16)}`;
}

// The question columns: first the event's current form fields, in form order,
// then fields that were removed from the form but still have old answers (D6).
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
        // "(removed)" tells the organizer this question is no longer on the form.
        columns.push({ fieldId: answer.fieldId, header: `${answer.label} (removed)` });
        knownFieldIds.add(answer.fieldId);
      }
    }
  }

  return columns;
}

// One registration → one CSV row, with the answers in the column order.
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
    // A question the person never saw (added later) stays an empty cell.
    row.push(answerByFieldId.get(column.fieldId));
  }
  return row;
}

// The CSV file and the Excel file share the same rows: a heading row, then one row per person.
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

// Returns { fileName, csvText }. The controller only sends it.
export async function exportRegistrationsCsv(eventId, organizationId, query) {
  const { event, rows } = await buildExportRows(eventId, organizationId, query);

  return {
    fileName: `${event.slug}-participants.csv`,
    csvText: buildCsv(rows),
  };
}

// Returns { fileName, excelBuffer }. Same people as the CSV, but with colors and column widths.
export async function exportRegistrationsExcel(eventId, organizationId, query) {
  const { event, rows } = await buildExportRows(eventId, organizationId, query);

  return {
    fileName: `${event.slug}-participants.xlsx`,
    excelBuffer: await buildExcelFile(rows),
  };
}
