// The registration form a participant fills in. It is built from the event's formFields,
// so every event can ask different questions (PDF Module 5).
// We check the answers with validateAnswers, the same function the server uses (D12).

import { useState } from "react";
import { validateAnswers } from "@app/shared";
import { getErrorMessage } from "../../api/client.js";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";

// Field type → the HTML input type. Other types get their own inputs in C10.
const inputTypes = {
  text: "text",
  email: "email",
  phone: "tel",
};

// A "*" after the label tells the participant the field is required.
function fieldLabel(field) {
  if (field.required) {
    return `${field.label} *`;
  }
  return field.label;
}

// One input for one field.
function FormFieldInput({ field, value, error, onChange }) {
  const fieldId = String(field._id);
  const inputType = inputTypes[field.type];

  // We show a note instead of breaking the form for a type we cannot show yet.
  if (!inputType) {
    return (
      <div>
        <p className="mb-1 text-sm font-medium text-gray-700">{fieldLabel(field)}</p>
        <p className="text-sm text-gray-500">This field type comes later.</p>
      </div>
    );
  }

  return (
    <Input
      label={fieldLabel(field)}
      id={`answer-${fieldId}`}
      type={inputType}
      value={value || ""}
      onChange={(event) => onChange(fieldId, event.target.value)}
      error={error}
    />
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
  }

  async function handleSubmit(event) {
    // We stop the browser from reloading the page.
    event.preventDefault();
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
