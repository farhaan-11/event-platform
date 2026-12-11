
import { useState } from "react";
import { validateAnswers } from "@app/shared";
import { getErrorMessage, getServerFieldErrors } from "../../api/client.js";
import Input from "../ui/Input.jsx";
import Textarea from "../ui/Textarea.jsx";
import Button from "../ui/Button.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";

const inputTypes = {
  text: "text",
  email: "email",
  phone: "tel",
  number: "number",
  date: "date",
};

const inputHints = {
  email: { placeholder: "name@example.com" },
  phone: { placeholder: "9876543210", hint: "10 to 15 digits" },
  number: { hint: "Numbers only" },
};

function fieldLabel(field) {
  if (field.required) {
    return `${field.label} *`;
  }
  return field.label;
}

function FieldError({ error }) {
  if (!error) {
    return null;
  }
  return <p className="mt-1 text-sm text-red-600">{error}</p>;
}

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

function CheckboxInput({ field, fieldId, value, error, onChange }) {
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

  return (
    <div>
      <p className="mb-1 text-sm font-medium text-gray-700">{fieldLabel(field)}</p>
      <p className="text-sm text-gray-500">This field type is not supported.</p>
    </div>
  );
}

function DynamicForm({ formFields, submitLabel = "Register", onSubmit, successMessage = "" }) {
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  function handleAnswerChange(fieldId, newValue) {
    setAnswers({ ...answers, [fieldId]: newValue });
    if (errors[fieldId]) {
      const otherErrors = { ...errors };
      delete otherErrors[fieldId];
      setErrors(otherErrors);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    // blocks a double submit
    if (isSubmitting) {
      return;
    }
    setFormError("");
    setIsSubmitted(false);

    const result = validateAnswers(formFields, answers);
    setErrors(result.errors);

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
      const serverFieldErrors = getServerFieldErrors(error);
      if (serverFieldErrors) {
        setErrors(serverFieldErrors);
      }
      setFormError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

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
