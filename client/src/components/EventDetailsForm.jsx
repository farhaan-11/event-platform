import { useState } from "react";
import { Building2, Globe, Link2, Mail, Phone, Tag, User } from "lucide-react";
import { eventCreateSchema, eventDetailsSchema, getFieldErrors, isStartInPast, START_IN_PAST_MESSAGE } from "@app/shared";
import { getErrorMessage, getServerFieldErrors } from "../api/client.js";
import { getTodayDate, joinDateAndTime, splitDateTime } from "../utils/dateTime.js";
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
    // An online event has no venue (the server clears it on the mode flip).
    // Optional chaining keeps the form open when venue is missing on reload.
    venueName: event.venue?.name ?? "",
    venueAddress: event.venue?.address ?? "",
    venueCity: event.venue?.city ?? "",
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

// One block of the form: the title and a short help text on the left, the fields on the right.
function FormSection({ title, description, children }) {
  return (
    <section className="grid gap-4 py-6 first:pt-0 2xl:grid-cols-3 2xl:gap-8">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <div className="@container space-y-4 2xl:col-span-2">{children}</div>
    </section>
  );
}

// One of the two big choices: "In person" or "Online".
function ModeOption({ value, checked, onChange, icon: Icon, title, text }) {
  let boxClasses = "border-slate-200 bg-white hover:border-slate-300";
  if (checked) {
    boxClasses = "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500";
  }

  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${boxClasses}`}>
      <input type="radio" name="mode" value={value} checked={checked} onChange={onChange} className="sr-only" />
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span>
        <span className="block text-sm font-semibold text-slate-900">{title}</span>
        <span className="block text-xs text-slate-500">{text}</span>
      </span>
    </label>
  );
}

// Step 1 of the setup screen. The same form creates a new event and edits a saved one.
// onSave gets the API-shaped details. It must throw the API error if saving fails.
// isNew: this is the "create" form, so the start time must be in the future.
function EventDetailsForm({ initialValues, submitLabel, onSave, isNew = false }) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const { isUploading, handleUploadingChange } = useUploadTracker();

  // One handler for all inputs: the input's "name" says which value to update.
  // We also drop the red error under this field, so the message does not stay
  // stuck while the organizer is fixing it.
  function handleChange(event) {
    const { name, value } = event.target;
    setValues({ ...values, [name]: value });
    setSavedMessage("");
    if (fieldErrors[name]) {
      const otherErrors = { ...fieldErrors };
      delete otherErrors[name];
      setFieldErrors(otherErrors);
    }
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
    // A new event also checks that it starts in the future.
    const details = toEventDetails(values);
    let schema = eventDetailsSchema;
    if (isNew) {
      schema = eventCreateSchema;
    }
    const result = schema.safeParse(details);
    if (!result.success) {
      setFieldErrors(toFormErrors(getFieldErrors(result.error), values));
      return;
    }

    // An old event can still be edited. We only stop a start time that was moved into the past.
    const isStartChanged = values.date !== initialValues.date || values.startTime !== initialValues.startTime;
    if (!isNew && isStartChanged && isStartInPast(details.startAt)) {
      setFieldErrors({ startTime: START_IN_PAST_MESSAGE });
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

  // This error shows at once while the organizer types, before pressing Save.
  const liveErrors = {};
  if (values.startTime && values.endTime && values.endTime <= values.startTime) {
    liveErrors.endTime = "End time must be after the start time";
  }
  const shownErrors = { ...liveErrors, ...fieldErrors };

  return (
    // noValidate: we show our own error messages instead of the browser's popups.
    <form onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className="mb-4">
          <ErrorMessage message={formError} />
        </div>
      )}

      <div className="divide-y divide-slate-100">
        <FormSection title="Basics" description="The name and the story of your event. Visitors see this first.">
          <Input
            label="Event name"
            id="name"
            name="name"
            maxLength={150}
            value={values.name}
            onChange={handleChange}
            error={shownErrors.name}
            hint={`${values.name.length} / 150`}
          />
          <Input
            label="Category"
            id="category"
            name="category"
            icon={Tag}
            maxLength={50}
            placeholder="e.g. Tech, Music, Workshop"
            value={values.category}
            onChange={handleChange}
            error={shownErrors.category}
          />
          <Textarea
            label="Description"
            id="description"
            name="description"
            maxLength={5000}
            value={values.description}
            onChange={handleChange}
            error={shownErrors.description}
            hint={`${values.description.length} / 5000`}
          />
        </FormSection>

        <FormSection title="Date and time" description="One day, in Indian time (IST). The start must be in the future.">
          <div className="grid gap-4 @lg:grid-cols-3">
            <Input
              label="Date"
              id="date"
              name="date"
              type="date"
              min={getTodayDate()}
              value={values.date}
              onChange={handleChange}
              error={shownErrors.date}
            />
            <Input
              label="Start time"
              id="startTime"
              name="startTime"
              type="time"
              value={values.startTime}
              onChange={handleChange}
              error={shownErrors.startTime}
            />
            <Input
              label="End time"
              id="endTime"
              name="endTime"
              type="time"
              min={values.startTime}
              value={values.endTime}
              onChange={handleChange}
              error={shownErrors.endTime}
            />
          </div>
        </FormSection>

        <FormSection title="Where" description="Choose how people join. Online events need a link.">
          <fieldset>
            <legend className="sr-only">Where does it happen?</legend>
            <div className="grid gap-3 @md:grid-cols-2">
              <ModeOption
                value="offline"
                checked={isOffline}
                onChange={handleChange}
                icon={Building2}
                title="In person"
                text="At a venue, with an address"
              />
              <ModeOption
                value="online"
                checked={!isOffline}
                onChange={handleChange}
                icon={Globe}
                title="Online"
                text="With a meeting link"
              />
            </div>
            {shownErrors.mode && <p className="mt-1.5 text-sm text-red-600">{shownErrors.mode}</p>}
          </fieldset>

          {isOffline && (
            <div className="grid gap-4 @md:grid-cols-2">
              <Input
                label="Venue name"
                id="venueName"
                name="venueName"
                maxLength={150}
                value={values.venueName}
                onChange={handleChange}
                error={shownErrors.venueName}
              />
              <Input
                label="City"
                id="venueCity"
                name="venueCity"
                maxLength={100}
                value={values.venueCity}
                onChange={handleChange}
                error={shownErrors.venueCity}
              />
              <Input
                label="Address"
                id="venueAddress"
                name="venueAddress"
                maxLength={300}
                className="@md:col-span-2"
                value={values.venueAddress}
                onChange={handleChange}
                error={shownErrors.venueAddress}
              />
            </div>
          )}

          {!isOffline && (
            <Input
              label="Online link"
              id="onlineUrl"
              name="onlineUrl"
              type="url"
              icon={Link2}
              maxLength={500}
              placeholder="https://meet.google.com/..."
              value={values.onlineUrl}
              onChange={handleChange}
              error={shownErrors.onlineUrl}
            />
          )}
        </FormSection>

        <FormSection title="Contact" description="Who visitors can reach about this event.">
          <Input
            label="Organizer name"
            id="organizerName"
            name="organizerName"
            icon={User}
            maxLength={100}
            value={values.organizerName}
            onChange={handleChange}
            error={shownErrors.organizerName}
          />
          <div className="grid gap-4 @md:grid-cols-2">
            <Input
              label="Contact email"
              id="contactEmail"
              name="contactEmail"
              type="email"
              icon={Mail}
              value={values.contactEmail}
              onChange={handleChange}
              error={shownErrors.contactEmail}
            />
            <Input
              label="Contact phone"
              id="contactPhone"
              name="contactPhone"
              type="tel"
              icon={Phone}
              value={values.contactPhone}
              onChange={handleChange}
              error={shownErrors.contactPhone}
            />
          </div>
        </FormSection>

        <FormSection title="Images" description="Optional. A wide banner and a small logo make the page look better.">
          <div className="grid gap-4 @md:grid-cols-2">
            <ImageUploadField
              label="Event banner"
              id="banner"
              imageUrl={values.bannerUrl}
              onImageChange={(newUrl) => handleImageChange("bannerUrl", newUrl)}
              onUploadingChange={handleUploadingChange}
              error={shownErrors.bannerUrl}
              hint="Shown wide at the top of the event page. JPG, PNG or WEBP, up to 5 MB."
            />
            <ImageUploadField
              label="Event logo"
              id="logo"
              imageUrl={values.logoUrl}
              onImageChange={(newUrl) => handleImageChange("logoUrl", newUrl)}
              onUploadingChange={handleUploadingChange}
              error={shownErrors.logoUrl}
              hint="A small square image works best."
            />
          </div>
        </FormSection>
      </div>

      {/* The save bar sticks to the bottom of the screen, so Save is always in reach. */}
      <div className="sticky bottom-0 -mx-5 -mb-5 mt-6 flex items-center justify-end gap-4 rounded-b-xl border-t border-slate-200 bg-white/90 px-5 py-4 backdrop-blur sm:-mx-6 sm:-mb-6 sm:px-6">
        {savedMessage && <span className="text-sm font-medium text-green-700">{savedMessage}</span>}
        {/* We wait for uploads to finish, else the new image URL would not be saved. */}
        <Button type="submit" variant="gradient" isLoading={isSaving} disabled={isUploading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export default EventDetailsForm;
