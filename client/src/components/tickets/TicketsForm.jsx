// Step 4 of the setup screen: ticket categories, the event's seat limit and
// when registration opens and closes. Same idea as Steps 2 and 3: we edit a draft
// and send it only on Save.

import { useState } from "react";
import { ticketsSchema, getFieldErrors } from "@app/shared";
import { getErrorMessage, getServerFieldErrors } from "../../api/client.js";
import { joinDateAndTime, splitDateTime } from "../../utils/dateTime.js";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";
import TicketRow from "./TicketRow.jsx";

// The same limit as the Zod schema.
const MAX_CATEGORIES = 10;

// A new category has no _id and no registrations yet. Seats start empty on purpose.
const emptyCategory = { name: "", quantity: "", soldCount: 0 };

// Inputs hold text, so numbers become strings here: 100 → "100".
function categoryToFormValues(category) {
  return {
    _id: category._id,
    name: category.name,
    quantity: String(category.quantity),
    soldCount: category.soldCount,
  };
}

// The form values for this event. A new event gets helpful defaults:
// one "General" ticket, registration opens now and closes when the event starts.
export function savedTicketValues(event) {
  let categories = [{ ...emptyCategory, name: "General" }];
  if (event.ticketCategories.length > 0) {
    categories = event.ticketCategories.map(categoryToFormValues);
  }

  let opens = splitDateTime(new Date().toISOString());
  if (event.registrationStartAt) {
    opens = splitDateTime(event.registrationStartAt);
  }

  let closes = splitDateTime(event.startAt);
  if (event.registrationEndAt) {
    closes = splitDateTime(event.registrationEndAt);
  }

  // An empty limit means "the total of all seats". We show it empty when it equals the total.
  let maxRegistrations = "";
  const totalSeats = countTotalSeats(event.ticketCategories);
  if (event.maxRegistrations > 0 && event.maxRegistrations !== totalSeats) {
    maxRegistrations = String(event.maxRegistrations);
  }

  return {
    categories,
    maxRegistrations,
    opensDate: opens.date,
    opensTime: opens.time,
    closesDate: closes.date,
    closesTime: closes.time,
  };
}

// "" → undefined, so Zod says "Enter the number of seats" instead of "must be at least 1".
function textToNumber(text) {
  if (text === "") {
    return undefined;
  }
  return Number(text);
}

function countTotalSeats(categories) {
  let totalSeats = 0;
  for (const category of categories) {
    const seats = Number(category.quantity);
    if (Number.isFinite(seats)) {
      totalSeats = totalSeats + seats;
    }
  }
  return totalSeats;
}

// The form values → the body that PUT /tickets expects (SPEC §3).
function toRequestBody(values) {
  const ticketCategories = values.categories.map((category) => ({
    _id: category._id,
    name: category.name,
    quantity: textToNumber(category.quantity),
  }));

  // Empty limit → null, and the server uses the total of all seats (D7).
  let maxRegistrations = null;
  if (values.maxRegistrations !== "") {
    maxRegistrations = Number(values.maxRegistrations);
  }

  return {
    ticketCategories,
    maxRegistrations,
    registrationStartAt: joinDateAndTime(values.opensDate, values.opensTime),
    registrationEndAt: joinDateAndTime(values.closesDate, values.closesTime),
  };
}

// onSave gets the checked body and must return the saved event from the server.
// It must throw the API error if saving fails.
function TicketsForm({ event, onSave }) {
  const [values, setValues] = useState(() => savedTicketValues(event));
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");

  // Every edit goes through here, so we mark the form as changed in one place.
  function changeValues(newValues) {
    setValues(newValues);
    setHasUnsavedChanges(true);
    setSavedMessage("");
  }

  function handleCategoryChange(categoryIndex, newCategory) {
    const newCategories = [...values.categories];
    newCategories[categoryIndex] = newCategory;
    changeValues({ ...values, categories: newCategories });
  }

  function handleAddCategory() {
    changeValues({ ...values, categories: [...values.categories, { ...emptyCategory }] });
  }

  function handleRemoveCategory(categoryIndex) {
    const newCategories = values.categories.filter((category, index) => index !== categoryIndex);
    // Errors are stored by position, so after a remove they would point at the wrong row.
    setFieldErrors({});
    changeValues({ ...values, categories: newCategories });
  }

  // One handler for the limit and date inputs: the input's "name" says which value to update.
  function handleInputChange(changeEvent) {
    const { name, value } = changeEvent.target;
    changeValues({ ...values, [name]: value });
  }

  async function handleSave() {
    setFieldErrors({});
    setFormError("");
    setSavedMessage("");

    // We check in the browser first with the same Zod schema the server uses.
    const result = ticketsSchema.safeParse(toRequestBody(values));
    if (!result.success) {
      setFieldErrors(getFieldErrors(result.error));
      setFormError("Please fix the highlighted fields");
      return;
    }

    setIsSaving(true);
    try {
      const savedEvent = await onSave(result.data);
      // We take the server's copy, so new tickets get their _id and the counts are fresh.
      setValues(savedTicketValues(savedEvent));
      setHasUnsavedChanges(false);
      setSavedMessage("Saved");
    } catch (error) {
      const serverFieldErrors = getServerFieldErrors(error);
      if (serverFieldErrors) {
        setFieldErrors(serverFieldErrors);
      }
      setFormError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  const totalSeats = countTotalSeats(values.categories);
  let eventLimit = totalSeats;
  if (values.maxRegistrations !== "") {
    eventLimit = Number(values.maxRegistrations);
  }
  const canAddCategory = values.categories.length < MAX_CATEGORIES;
  // At least one ticket must stay, the same rule as the Zod schema.
  const canRemoveCategory = values.categories.length > 1;

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div>
          <h2 className="font-semibold text-gray-800">Ticket categories</h2>
          <p className="text-sm text-gray-500">All tickets are free. Each one has its own seats.</p>
        </div>

        {values.categories.map((category, categoryIndex) => (
          <TicketRow
            key={category._id || `new-${categoryIndex}`}
            category={category}
            categoryIndex={categoryIndex}
            errors={fieldErrors}
            canRemove={canRemoveCategory}
            onChange={(newCategory) => handleCategoryChange(categoryIndex, newCategory)}
            onRemove={() => handleRemoveCategory(categoryIndex)}
          />
        ))}

        {fieldErrors.ticketCategories && (
          <p className="text-sm text-red-600">{fieldErrors.ticketCategories}</p>
        )}

        {canAddCategory && (
          <Button variant="secondary" onClick={handleAddCategory}>
            + Add ticket
          </Button>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold text-gray-800">Event limit</h2>
        <Input
          className="max-w-xs"
          label="Most people who can register (optional)"
          id="maxRegistrations"
          name="maxRegistrations"
          type="number"
          min="1"
          step="1"
          placeholder={`Empty = all ticket seats (${totalSeats})`}
          value={values.maxRegistrations}
          onChange={handleInputChange}
          error={fieldErrors.maxRegistrations}
        />
        <p className="text-sm text-gray-500">
          Total seats: {totalSeats}. Event limit: {eventLimit}.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold text-gray-800">Registration dates</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Opens on"
            id="opensDate"
            name="opensDate"
            type="date"
            value={values.opensDate}
            onChange={handleInputChange}
            error={fieldErrors.registrationStartAt}
          />
          <Input
            label="Opens at"
            id="opensTime"
            name="opensTime"
            type="time"
            value={values.opensTime}
            onChange={handleInputChange}
          />
          <Input
            label="Closes on"
            id="closesDate"
            name="closesDate"
            type="date"
            value={values.closesDate}
            onChange={handleInputChange}
            error={fieldErrors.registrationEndAt}
          />
          <Input
            label="Closes at"
            id="closesTime"
            name="closesTime"
            type="time"
            value={values.closesTime}
            onChange={handleInputChange}
          />
        </div>
        <p className="text-sm text-gray-500">Registration must close before the event ends.</p>
      </section>

      <div className="flex flex-wrap items-center gap-3 border-t border-gray-200 pt-4">
        <Button isLoading={isSaving} onClick={handleSave}>
          Save tickets
        </Button>
        {hasUnsavedChanges && <span className="text-sm text-amber-600">Unsaved changes</span>}
        {savedMessage && <span className="text-sm text-green-600">{savedMessage}</span>}
      </div>
      {formError && <ErrorMessage message={formError} />}
    </div>
  );
}

export default TicketsForm;
