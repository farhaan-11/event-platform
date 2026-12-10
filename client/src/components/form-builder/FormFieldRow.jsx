import {
  AlignLeft,
  Calendar,
  CheckSquare,
  ChevronDownSquare,
  CircleDot,
  Hash,
  Lock,
  Mail,
  Phone,
  Trash2,
  Type,
} from "lucide-react";
import { OPTION_FIELD_TYPES } from "@app/shared";
import Input from "../ui/Input.jsx";
import Select from "../ui/Select.jsx";
import OptionsEditor from "./OptionsEditor.jsx";

// All 9 types the organizer can pick (PDF Module 5), in the order shown in the list.
const builderTypes = [
  { value: "text", label: "Short text", icon: Type },
  { value: "textarea", label: "Long text", icon: AlignLeft },
  { value: "email", label: "Email", icon: Mail },
  { value: "phone", label: "Phone", icon: Phone },
  { value: "number", label: "Number", icon: Hash },
  { value: "date", label: "Date", icon: Calendar },
  { value: "dropdown", label: "Dropdown", icon: ChevronDownSquare },
  { value: "radio", label: "Radio (pick one)", icon: CircleDot },
  { value: "checkbox", label: "Checkbox (pick many)", icon: CheckSquare },
];

function getBuilderType(type) {
  const builderType = builderTypes.find((item) => item.value === type);
  if (builderType) {
    return builderType;
  }
  return builderTypes[0];
}

function needsOptions(type) {
  return OPTION_FIELD_TYPES.includes(type);
}

// One question of the form: label, type, required, options, and a Remove button.
// Full Name and Email (isSystem) are locked: nothing here can change them (A2).
function FormFieldRow({ field, fieldIndex, errors, onChange, onRemove }) {
  const idStart = `form-field-${fieldIndex}`;
  const errorStart = `formFields.${fieldIndex}`;
  const builderType = getBuilderType(field.type);
  const TypeIcon = builderType.icon;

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
    <div className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
        <TypeIcon className="h-4 w-4" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1 space-y-3">
        {field.isSystem && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Locked: every registration needs this field
          </p>
        )}

        <div className="grid gap-3 @lg:grid-cols-[1fr_12rem]">
          <Input
            label="Question"
            id={`${idStart}-label`}
            placeholder="e.g. College name"
            maxLength={100}
            value={field.label}
            disabled={field.isSystem}
            onChange={(event) => onChange({ ...field, label: event.target.value })}
            error={errors[`${errorStart}.label`]}
          />

          {isTypeLocked ? (
            <div>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Type</span>
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                {builderType.label}
              </p>
            </div>
          ) : (
            <Select
              label="Type"
              id={`${idStart}-type`}
              value={field.type}
              onChange={(event) => handleTypeChange(event.target.value)}
            >
              {builderTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          )}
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

        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={field.required}
              disabled={field.isSystem}
              onChange={(event) => onChange({ ...field, required: event.target.checked })}
            />
            Required
          </label>

          {!field.isSystem && (
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default FormFieldRow;
