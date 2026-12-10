import { useState } from "react";
import { eventDetailsSchema, getFieldErrors } from "@app/shared";
import { getErrorMessage, getServerFieldErrors } from "../api/client.js";
import { joinDateAndTime, splitDateTime } from "../utils/dateTime.js";
import Input from "./ui/Input.jsx";
import Textarea from "./ui/Textarea.jsx";
import Button from "./ui/Button.jsx";
import ErrorMessage from "./ui/ErrorMessage.jsx";
import ImageUploadField from "./ui/ImageUploadField.jsx";
import { useUploadTracker } from "../hooks/useUploadTracker.js";

// The form keeps every value flat (venueName, startTime …), because that is easy to bind to inputs.
// Before saving we turn it into the shape the API wants (venue: { … }, startAt …).

// Empty form for a new event. Organizer and contact start with the organization's own details.
export function newEventValues(organization) {
  return {
    name: "",
    description: "",
    category: "",
    date: "",
    startTime: "",
    endTime: "",
    mode: "offline",
    venueName: "",
    venueAddress: "",
    venueCity: "",
    onlineUrl: "",
    organizerName: organization.name,
    contactEmail: organization.email,
    contactPhone: organization.phone,
    bannerUrl: "",
    logoUrl: "",
  };
}

// Form values from a saved event, for editing.
export function savedEventValues(event) {
  const start = splitDateTime(event.startAt);
  const end = splitDateTime(event.endAt);

  return {
    name: event.name,
    description: event.description,
    category: event.category,
    date: start.date,
    startTime: start.time,
    endTime: end.time,
    mode: event.mode,
    venueName: event.venue.name,
    venueAddress: event.venue.address,
    venueCity: event.venue.city,
    onlineUrl: event.onlineUrl,
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    bannerUrl: event.bannerUrl,
    logoUrl: event.logoUrl,
  };
}

// One date for the whole event (A10): start and end use the same date.
function toEventDetails(values) {
  return {
    name: values.name,
    description: values.description,
    category: values.category,
    startAt: joinDateAndTime(values.date, values.startTime),
    endAt: joinDateAndTime(values.date, values.endTime),
    mode: values.mode,
    venue: {
      name: values.venueName,
      address: values.venueAddress,
      city: values.venueCity,
    },
    onlineUrl: values.onlineUrl,
    organizerName: values.organizerName,
    contactEmail: values.contactEmail,
    contactPhone: values.contactPhone,
    bannerUrl: values.bannerUrl,
    logoUrl: values.logoUrl,
  };
}

// Error names from Zod or the server → the input that should show the message.
const errorFieldNames = {
  startAt: "startTime",
  endAt: "endTime",
  venue: "venueName",
  "venue.name": "venueName",
  "venue.address": "venueAddress",
  "venue.city": "venueCity",
};

function toFormErrors(apiErrors, values) {
  const formErrors = {};

  for (const [apiFieldName, message] of Object.entries(apiErrors)) {
    const formFieldName = errorFieldNames[apiFieldName] || apiFieldName;
    formErrors[formFieldName] = message;
  }

  // Without a date both times look broken, so we point the user to the date instead.
  if (!values.date) {
    formErrors.date = "Choose the event date";
    delete formErrors.startTime;
    delete formErrors.endTime;
  }

  return formErrors;
}

// Step 1 of the setup screen. The same form creates a new event and edits a saved one.
// onSave gets the API-shaped details. It must throw the API error if saving fails.
function EventDetailsForm({ initialValues, submitLabel, onSave }) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const { isUploading, handleUploadingChange } = useUploadTracker();

  // One handler for all inputs: the input's "name" says which value to update.
  function handleChange(event) {
    const { name, value } = event.target;
    setValues({ ...values, [name]: value });
    setSavedMessage("");
  }

  // Banner and logo give us a URL, not an input event. Uploads finish later, maybe both
  // at once, so we update from the newest values (currentValues) and never undo other changes.
  function handleImageChange(fieldName, newUrl) {
    setValues((currentValues) => ({ ...currentValues, [fieldName]: newUrl }));
    setSavedMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldErrors({});
    setFormError("");
    setSavedMessage("");

    // We check in the browser first with the same Zod schema the server uses.
    const result = eventDetailsSchema.safeParse(toEventDetails(values));
    if (!result.success) {
      setFieldErrors(toFormErrors(getFieldErrors(result.error), values));
      return;
    }

    setIsSaving(true);
    try {
      await onSave(result.data);
      setSavedMessage("Saved");
    } catch (error) {
      const serverFieldErrors = getServerFieldErrors(error);
      if (serverFieldErrors) {
        setFieldErrors(toFormErrors(serverFieldErrors, values));
      } else {
        setFormError(getErrorMessage(error));
      }
    } finally {
      setIsSaving(false);
    }
  }

  const isOffline = values.mode === "offline";

  return (
    // noValidate: we show our own error messages instead of the browser's popups.
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <ErrorMessage message={formError} />}

      <Input
        label="Event name"
        id="name"
        name="name"
        value={values.name}
        onChange={handleChange}
        error={fieldErrors.name}
      />
      <Textarea
        label="Description"
        id="description"
        name="description"
        value={values.description}
        onChange={handleChange}
        error={fieldErrors.description}
      />
      <Input
        label="Category"
        id="category"
        name="category"
        placeholder="e.g. Tech, Music, Workshop"
        value={values.category}
        onChange={handleChange}
        error={fieldErrors.category}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          label="Date"
          id="date"
          name="date"
          type="date"
          value={values.date}
          onChange={handleChange}
          error={fieldErrors.date}
        />
        <Input
          label="Start time"
          id="startTime"
          name="startTime"
          type="time"
          value={values.startTime}
          onChange={handleChange}
          error={fieldErrors.startTime}
        />
        <Input
          label="End time"
          id="endTime"
          name="endTime"
          type="time"
          value={values.endTime}
          onChange={handleChange}
          error={fieldErrors.endTime}
        />
      </div>

      <fieldset>
        <legend className="mb-1 block text-sm font-medium text-gray-700">Where does it happen?</legend>
        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="radio"
              name="mode"
              value="offline"
              checked={values.mode === "offline"}
              onChange={handleChange}
            />
            Offline (at a venue)
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="radio"
              name="mode"
              value="online"
              checked={values.mode === "online"}
              onChange={handleChange}
            />
            Online
          </label>
        </div>
        {fieldErrors.mode && <p className="mt-1 text-sm text-red-600">{fieldErrors.mode}</p>}
      </fieldset>

      {isOffline && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Venue name"
            id="venueName"
            name="venueName"
            value={values.venueName}
            onChange={handleChange}
            error={fieldErrors.venueName}
          />
          <Input
            label="City"
            id="venueCity"
            name="venueCity"
            value={values.venueCity}
            onChange={handleChange}
            error={fieldErrors.venueCity}
          />
          <Input
            label="Address"
            id="venueAddress"
            name="venueAddress"
            className="sm:col-span-2"
            value={values.venueAddress}
            onChange={handleChange}
            error={fieldErrors.venueAddress}
          />
        </div>
      )}

      {!isOffline && (
        <Input
          label="Online link"
          id="onlineUrl"
          name="onlineUrl"
          type="url"
          placeholder="https://meet.google.com/..."
          value={values.onlineUrl}
          onChange={handleChange}
          error={fieldErrors.onlineUrl}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          label="Organizer name"
          id="organizerName"
          name="organizerName"
          value={values.organizerName}
          onChange={handleChange}
          error={fieldErrors.organizerName}
        />
        <Input
          label="Contact email"
          id="contactEmail"
          name="contactEmail"
          type="email"
          value={values.contactEmail}
          onChange={handleChange}
          error={fieldErrors.contactEmail}
        />
        <Input
          label="Contact phone"
          id="contactPhone"
          name="contactPhone"
          type="tel"
          value={values.contactPhone}
          onChange={handleChange}
          error={fieldErrors.contactPhone}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ImageUploadField
          label="Event banner (optional)"
          id="banner"
          imageUrl={values.bannerUrl}
          onImageChange={(newUrl) => handleImageChange("bannerUrl", newUrl)}
          onUploadingChange={handleUploadingChange}
          error={fieldErrors.bannerUrl}
          hint="Shown wide at the top of the event page. JPG, PNG or WEBP, up to 5 MB."
        />
        <ImageUploadField
          label="Event logo (optional)"
          id="logo"
          imageUrl={values.logoUrl}
          onImageChange={(newUrl) => handleImageChange("logoUrl", newUrl)}
          onUploadingChange={handleUploadingChange}
          error={fieldErrors.logoUrl}
          hint="A small square image works best."
        />
      </div>

      <div className="flex items-center gap-3">
        {/* We wait for uploads to finish, else the new image URL would not be saved. */}
        <Button type="submit" isLoading={isSaving} disabled={isUploading}>
          {submitLabel}
        </Button>
        {savedMessage && <span className="text-sm text-green-700">{savedMessage}</span>}
      </div>
    </form>
  );
}

export default EventDetailsForm;
