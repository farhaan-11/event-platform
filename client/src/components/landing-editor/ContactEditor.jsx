import Textarea from "../ui/Textarea.jsx";

// Edits a Contact section. The name, email and phone come from Step 1 (D16),
// so the organizer only writes an extra note here.
function ContactEditor({ section, sectionIndex, errors, errorPath, onDataChange }) {
  function handleNoteChange(event) {
    onDataChange({ ...section.data, note: event.target.value });
  }

  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-500">
        The organizer name, email and phone from Step 1 are shown here automatically.
      </p>
      <Textarea
        label="Note (optional)"
        id={`section-${sectionIndex}-note`}
        rows={2}
        placeholder="e.g. Call us between 10 am and 6 pm"
        value={section.data.note}
        onChange={handleNoteChange}
        error={errors[`${errorPath}.data.note`]}
      />
    </div>
  );
}

export default ContactEditor;
