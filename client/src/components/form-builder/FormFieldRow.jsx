import { OPTION_FIELD_TYPES } from "@app/shared";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";
import OptionsEditor from "./OptionsEditor.jsx";

// All 9 types the organizer can pick (PDF Module 5), in the order shown in the list.
const builderTypes = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "dropdown", label: "Dropdown" },
  { value: "radio", label: "Radio (pick one)" },
  { value: "checkbox", label: "Checkbox (pick many)" },
];

function getTypeName(type) {
  const builderType = builderTypes.find((item) => item.value === type);
  if (builderType) {
    return builderType.label;
  }
  return type;
}

function needsOptions(type) {
  return OPTION_FIELD_TYPES.includes(type);
}

// One question of the form: label, type, required, options, and a Remove button.
// Full Name and Email (isSystem) are locked: nothing here can change them (A2).
function FormFieldRow({ field, fieldIndex, errors, onChange, onRemove }) {
  const idStart = `form-field-${fieldIndex}`;
  const errorStart = `formFields.${fieldIndex}`;

  // Phone (a field with a key) keeps its type, so registrations can copy the number (A12).
  const isTypeLocked = field.isSystem || Boolean(field.key);

  // We keep the old options when the type changes, so switching back does not lose them.
  // The schema empties them on Save for types that do not use options.
  function handleTypeChange(newType) {
    let newOptions = field.options;
    // We give one empty box, so the organizer sees where to type the first option.
    if (needsOptions(newType) && field.options.length === 0) {
      newOptions = [""];
    }
    onChange({ ...field, type: newType, options: newOptions });
  }

  return (
    <div className="rounded-md border border-gray-200 p-3">
      {field.isSystem && (
        <p className="mb-2 text-xs font-semibold uppercase text-gray-400">
          🔒 Locked: every registration needs this field
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <Input
          label="Question"
          id={`${idStart}-label`}
          placeholder="e.g. College name"
          value={field.label}
          disabled={field.isSystem}
          onChange={(event) => onChange({ ...field, label: event.target.value })}
          error={errors[`${errorStart}.label`]}
        />

        <div>
          <label htmlFor={`${idStart}-type`} className="mb-1 block text-sm font-medium text-gray-700">
            Type
          </label>
          {isTypeLocked && (
            <p id={`${idStart}-type`} className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600">
              {getTypeName(field.type)}
            </p>
          )}
          {!isTypeLocked && (
            <select
              id={`${idStart}-type`}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              value={field.type}
              onChange={(event) => handleTypeChange(event.target.value)}
            >
              {builderTypes.map((builderType) => (
                <option key={builderType.value} value={builderType.value}>
                  {builderType.label}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {needsOptions(field.type) && (
        <OptionsEditor
          options={field.options}
          idStart={idStart}
          errorStart={errorStart}
          errors={errors}
          onChange={(newOptions) => onChange({ ...field, options: newOptions })}
        />
      )}

      <div className="mt-3 flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={field.required}
            disabled={field.isSystem}
            onChange={(event) => onChange({ ...field, required: event.target.checked })}
          />
          Required
        </label>

        {!field.isSystem && (
          <Button variant="secondary" onClick={onRemove}>
            Remove
          </Button>
        )}
      </div>
    </div>
  );
}

export default FormFieldRow;
