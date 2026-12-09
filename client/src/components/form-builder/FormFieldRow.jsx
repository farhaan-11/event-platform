import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";

// The types the organizer can pick in this step. The other types (dropdown, date …)
// need an options editor and get added in C10.
const builderTypes = [
  { value: "text", label: "Short text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
];

// Names for every type, so a field saved with another type still shows a clear name.
const typeNames = {
  text: "Short text",
  textarea: "Long text",
  email: "Email",
  phone: "Phone",
  number: "Number",
  date: "Date",
  dropdown: "Dropdown",
  radio: "Radio",
  checkbox: "Checkbox",
};

function isBuilderType(type) {
  return builderTypes.some((builderType) => builderType.value === type);
}

// One question of the form: label, type, required, and a Remove button.
// Full Name and Email (isSystem) are locked: nothing here can change them (A2).
function FormFieldRow({ field, fieldIndex, errors, onChange, onRemove }) {
  const idStart = `form-field-${fieldIndex}`;
  const errorStart = `formFields.${fieldIndex}`;

  // Phone (a field with a key) keeps its type, so registrations can copy the number (A12).
  // A type this step does not offer yet also stays as it is.
  const isTypeLocked = field.isSystem || Boolean(field.key) || !isBuilderType(field.type);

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
              {typeNames[field.type]}
            </p>
          )}
          {!isTypeLocked && (
            <select
              id={`${idStart}-type`}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              value={field.type}
              onChange={(event) => onChange({ ...field, type: event.target.value })}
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
