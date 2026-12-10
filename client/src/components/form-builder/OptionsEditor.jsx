// The list of choices for a dropdown, radio or checkbox field (PDF Module 5).
// The organizer types each option in its own box, and can add or remove options.

import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";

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
    <div className="mt-3 rounded-md bg-gray-50 p-3">
      <p className="mb-2 text-sm font-medium text-gray-700">Options</p>

      <div className="space-y-2">
        {options.map((option, optionIndex) => (
          // We use the position as the key: two options can have the same text while typing.
          <div key={optionIndex} className="flex items-start gap-2">
            <Input
              className="flex-1"
              id={`${idStart}-option-${optionIndex}`}
              aria-label={`Option ${optionIndex + 1}`}
              placeholder={`Option ${optionIndex + 1}`}
              value={option}
              onChange={(event) => handleOptionChange(optionIndex, event.target.value)}
              error={errors[`${errorStart}.options.${optionIndex}`]}
            />
            <Button variant="secondary" onClick={() => handleRemoveOption(optionIndex)}>
              Remove
            </Button>
          </div>
        ))}
      </div>

      {listError && <p className="mt-2 text-sm text-red-600">{listError}</p>}

      {canAddOption && (
        <Button variant="secondary" className="mt-2" onClick={handleAddOption}>
          + Add option
        </Button>
      )}
    </div>
  );
}

export default OptionsEditor;
