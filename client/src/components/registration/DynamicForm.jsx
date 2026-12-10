// The registration form a participant fills in. It is built from the event's formFields,
// so every event can ask different questions (PDF Module 5).
// We check the answers with validateAnswers, the same function the server uses (D12).

import { useState } from "react";
import { validateAnswers } from "@app/shared";
import { getErrorMessage, getServerFieldErrors } from "../../api/client.js";
import Input from "../ui/Input.jsx";
import Textarea from "../ui/Textarea.jsx";
import Button from "../ui/Button.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";

// Field type → the HTML input type, for the types that use a plain <input>.
const inputTypes = {
  text: "text",
  email: "email",
  phone: "tel",
  number: "number",
  date: "date",
};

// A short help text or example under some inputs, so the participant knows the format (V9).
const inputHints = {
  email: { placeholder: "name@example.com" },
  phone: { placeholder: "9876543210", hint: "10 to 15 digits" },
  number: { hint: "Numbers only" },
};

// A "*" after the label tells the participant the field is required.
function fieldLabel(field) {
  if (field.required) {
    return `${field.label} *`;
  }
  return field.label;
}

// A red message under a field, the same look as in Input.
function FieldError({ error }) {
  if (!error) {
    return null;
  }
  return <p className="mt-1 text-sm text-red-600">{error}</p>;
}

// Long text: a bigger box for answers like an address.
function LongTextInput({ field, fieldId, value, error, onChange }) {
  return (
    <Textarea
      label={fieldLabel(field)}
      id={`answer-${fieldId}`}
      rows={3}
      value={value || ""}
      onChange={(event) => onChange(fieldId, event.target.value)}
      error={error}
    />
  );
}

// Dropdown: the participant picks one option from a list.
// The first empty choice means "nothing picked yet", so a required check works.
// In all option lists we use the position as the key: in the builder preview two
// options can have the same text while the organizer is still typing.
function DropdownInput({ field, fieldId, value, error, onChange }) {
  let borderClass = "border-gray-300 focus:border-indigo-500";
  if (error) {
    borderClass = "border-red-500 focus:border-red-500";
  }

  return (
    <div>
      <label htmlFor={`answer-${fieldId}`} className="mb-1 block text-sm font-medium text-gray-700">
        {fieldLabel(field)}
      </label>
      <select
        id={`answer-${fieldId}`}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-md border bg-white px-3 py-2 text-sm outline-none ${borderClass}`}
        value={value || ""}
        onChange={(event) => onChange(fieldId, event.target.value)}
      >
        <option value="">Select…</option>
        {field.options.map((option, optionIndex) => (
          <option key={optionIndex} value={option}>
            {option}
          </option>
        ))}
      </select>
      <FieldError error={error} />
    </div>
  );
}

// Radio: the participant picks exactly one option. The answer is one string.
function RadioInput({ field, fieldId, value, error, onChange }) {
  return (
    <fieldset>
      <legend className="mb-1 block text-sm font-medium text-gray-700">{fieldLabel(field)}</legend>
      <div className="space-y-1">
        {field.options.map((option, optionIndex) => (
          <label key={optionIndex} className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="radio"
              name={`answer-${fieldId}`}
              value={option}
              checked={value === option}
              onChange={() => onChange(fieldId, option)}
            />
            {option}
          </label>
        ))}
      </div>
      <FieldError error={error} />
    </fieldset>
  );
}

// Checkbox: the participant can tick many options. The answer is an array.
function CheckboxInput({ field, fieldId, value, error, onChange }) {
  // We start with an empty list when nothing is ticked yet.
  let selectedOptions = [];
  if (Array.isArray(value)) {
    selectedOptions = value;
  }

  function handleToggle(option, isChecked) {
    let newSelectedOptions;
    if (isChecked) {
      newSelectedOptions = [...selectedOptions, option];
    } else {
      newSelectedOptions = selectedOptions.filter((selectedOption) => selectedOption !== option);
    }
    onChange(fieldId, newSelectedOptions);
  }

  return (
    <fieldset>
      <legend className="mb-1 block text-sm font-medium text-gray-700">{fieldLabel(field)}</legend>
      <div className="space-y-1">
        {field.options.map((option, optionIndex) => (
          <label key={optionIndex} className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              value={option}
              checked={selectedOptions.includes(option)}
              onChange={(event) => handleToggle(option, event.target.checked)}
            />
            {option}
          </label>
        ))}
      </div>
      <FieldError error={error} />
    </fieldset>
  );
}

// Short text, email, phone, number and date: one plain <input>.
// Number answers stay as text here ("21"); the shared check turns them into numbers.
function PlainInput({ field, fieldId, value, error, onChange }) {
  return (
    <Input
      label={fieldLabel(field)}
      id={`answer-${fieldId}`}
      type={inputTypes[field.type]}
      {...inputHints[field.type]}
      value={value || ""}
      onChange={(event) => onChange(fieldId, event.target.value)}
      error={error}
    />
  );
}

// One input for one field: we pick the right input for the field's type.
function FormFieldInput({ field, value, error, onChange }) {
  const fieldId = String(field._id);
  const inputProps = { field, fieldId, value, error, onChange };

  if (field.type === "textarea") {
    return <LongTextInput {...inputProps} />;
  }
  if (field.type === "dropdown") {
    return <DropdownInput {...inputProps} />;
  }
  if (field.type === "radio") {
    return <RadioInput {...inputProps} />;
  }
  if (field.type === "checkbox") {
    return <CheckboxInput {...inputProps} />;
  }
  if (inputTypes[field.type]) {
    return <PlainInput {...inputProps} />;
  }

  // We show a note instead of breaking the form for a type we do not know.
  return (
    <div>
      <p className="mb-1 text-sm font-medium text-gray-700">{fieldLabel(field)}</p>
      <p className="text-sm text-gray-500">This field type is not supported.</p>
    </div>
  );
}

// formFields: each field needs an _id, because answers are stored by field id.
// onSubmit gets the clean values ({ [fieldId]: value }). It may throw an API error.
// successMessage (optional) is shown after onSubmit works, e.g. in the Step 3 preview.
function DynamicForm({ formFields, submitLabel = "Register", onSubmit, successMessage = "" }) {
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  function handleAnswerChange(fieldId, newValue) {
    setAnswers({ ...answers, [fieldId]: newValue });
    // The red error under this field goes away as soon as the participant starts
    // fixing the answer, so the message does not stay stuck until the next Register click.
    if (errors[fieldId]) {
      const otherErrors = { ...errors };
      delete otherErrors[fieldId];
      setErrors(otherErrors);
    }
  }

  async function handleSubmit(event) {
    // We stop the browser from reloading the page.
    event.preventDefault();
    // Pressing Enter twice quickly, or clicking Register before the button disables,
    // must not send the form a second time.
    if (isSubmitting) {
      return;
    }
    setFormError("");
    setIsSubmitted(false);

    const result = validateAnswers(formFields, answers);
    setErrors(result.errors);

    // We stop here if any answer is wrong, so nothing is sent.
    const hasErrors = Object.keys(result.errors).length > 0;
    if (hasErrors) {
      setFormError("Please fix the highlighted fields");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(result.values);
      setIsSubmitted(true);
    } catch (error) {
      // The server names the wrong fields by id, so we show each message under its input.
      const serverFieldErrors = getServerFieldErrors(error);
      if (serverFieldErrors) {
        setErrors(serverFieldErrors);
      }
      setFormError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  // noValidate: we turn off the browser's own checks, so the participant sees
  // our messages, the same ones the server sends.
  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      {formFields.map((field) => {
        const fieldId = String(field._id);
        return (
          <FormFieldInput
            key={fieldId}
            field={field}
            value={answers[fieldId]}
            error={errors[fieldId]}
            onChange={handleAnswerChange}
          />
        );
      })}

      <Button type="submit" isLoading={isSubmitting}>
        {submitLabel}
      </Button>
      {formError && <ErrorMessage message={formError} />}
      {isSubmitted && successMessage && (
        <p className="text-sm text-green-600">{successMessage}</p>
      )}
    </form>
  );
}

export default DynamicForm;
