import Input from "../ui/Input.jsx";
import Textarea from "../ui/Textarea.jsx";

// Edits a Venue Details section. The address (or online link) comes from Step 1 (D16),
// so the organizer only adds a map link and notes here.
function VenueEditor({ section, sectionIndex, errors, errorPath, onDataChange }) {
  function handleChange(fieldName, newValue) {
    onDataChange({ ...section.data, [fieldName]: newValue });
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500">
        The venue address (or the online link) from Step 1 is shown here automatically.
      </p>
      <Input
        label="Map link (optional)"
        id={`section-${sectionIndex}-map-url`}
        type="url"
        placeholder="https://maps.google.com/..."
        value={section.data.mapUrl}
        onChange={(event) => handleChange("mapUrl", event.target.value)}
        error={errors[`${errorPath}.data.mapUrl`]}
      />
      <Textarea
        label="Notes (optional)"
        id={`section-${sectionIndex}-venue-notes`}
        rows={2}
        placeholder="e.g. Enter from Gate 2. Parking is free."
        value={section.data.notes}
        onChange={(event) => handleChange("notes", event.target.value)}
        error={errors[`${errorPath}.data.notes`]}
      />
    </div>
  );
}

export default VenueEditor;
