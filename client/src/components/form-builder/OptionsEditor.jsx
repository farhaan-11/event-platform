// The list of choices for a dropdown, radio or checkbox field (PDF Module 5).
// The organizer types each option in its own box, and can add or remove options.

import { Plus, X } from "lucide-react";
import Input from "../ui/Input.jsx";

// The same limit as the Zod schema (formFields.js).
const MAX_OPTIONS = 20;

// options: the current list of option texts.
// errorStart: where this field's errors start, e.g. "formFields.3".
// onChange gets the new list of options.
function OptionsEditor({ options, idStart, errorStart, errors, onChange }) {
  function handleOptionChange(optionIndex, newText) {
    const newOptions = [...options];
    newOptions[optionIndex] = newText;
    onChange(newOptions);
  }

  function handleAddOption() {
    onChange([...options, ""]);
  }

  function handleRemoveOption(optionIndex) {
    const newOptions = options.filter((option, index) => index !== optionIndex);
    onChange(newOptions);
  }

  const canAddOption = options.length < MAX_OPTIONS;
  // An error about the whole list, e.g. "Add at least one option".
  const listError = errors[`${errorStart}.options`];

  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="mb-2 text-sm font-medium text-slate-700">Options</p>

      <div className="space-y-2">
        {options.map((option, optionIndex) => (
          // We use the position as the key: two options can have the same text while typing.
          <div key={optionIndex} className="flex items-start gap-2">
            <Input
              className="flex-1"
              id={`${idStart}-option-${optionIndex}`}
              aria-label={`Option ${optionIndex + 1}`}
              placeholder={`Option ${optionIndex + 1}`}
              maxLength={100}
              value={option}
              onChange={(event) => handleOptionChange(optionIndex, event.target.value)}
              error={errors[`${errorStart}.options.${optionIndex}`]}
            />
            <button
              type="button"
              aria-label={`Remove option ${optionIndex + 1}`}
              onClick={() => handleRemoveOption(optionIndex)}
              className="mt-1.5 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      {listError && <p className="mt-2 text-sm text-red-600">{listError}</p>}

      {canAddOption && (
        <button
          type="button"
          onClick={handleAddOption}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add option
        </button>
      )}
    </div>
  );
}

export default OptionsEditor;
