
import { z } from "zod";
import { objectIdField, dateTimeField } from "./common.js";

const MAX_CATEGORIES = 10;
const MAX_QUANTITY = 100000;

const ticketCategory = z.object({
  _id: objectIdField.optional(),
  name: z
    .string({ error: "Ticket name is required" })
    .trim()
    .min(1, "Ticket name is required")
    .max(50, "Ticket name can be at most 50 characters"),
  quantity: z
    .number({ error: "Enter the number of seats" })
    .int("Seats must be a whole number")
    .min(1, "Seats must be at least 1")
    .max(MAX_QUANTITY, `Seats can be at most ${MAX_QUANTITY}`),
});

const ticketFields = z.object({
  ticketCategories: z
    .array(ticketCategory, { error: "Ticket categories are required" })
    .min(1, "Add at least one ticket category")
    .max(MAX_CATEGORIES, `You can add at most ${MAX_CATEGORIES} ticket categories`),
  maxRegistrations: z
    .number({ error: "Enter a number" })
    .int("Must be a whole number")
    .min(1, "Must be at least 1")
    .nullable()
    .optional(),
  registrationStartAt: dateTimeField("Enter a valid registration start date and time"),
  registrationEndAt: dateTimeField("Enter a valid registration end date and time"),
});

function checkUniqueNames(ticketData, context) {
  const seenNames = new Set();
  ticketData.ticketCategories.forEach((category, index) => {
    const lowerName = category.name.toLowerCase();
    if (seenNames.has(lowerName)) {
      context.addIssue({
        code: "custom",
        path: ["ticketCategories", index, "name"],
        message: "Another ticket already has this name",
      });
    }
    seenNames.add(lowerName);
  });
}

function checkRegistrationDates(ticketData, context) {
  const startAt = new Date(ticketData.registrationStartAt);
  const endAt = new Date(ticketData.registrationEndAt);
  if (endAt <= startAt) {
    context.addIssue({
      code: "custom",
      path: ["registrationEndAt"],
      message: "Registration must end after it starts",
    });
  }
}

function checkTicketRules(ticketData, context) {
  checkUniqueNames(ticketData, context);
  checkRegistrationDates(ticketData, context);
}

export const ticketsSchema = ticketFields.superRefine(checkTicketRules);
