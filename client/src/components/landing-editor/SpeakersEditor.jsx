import Input from "../ui/Input.jsx";
import Textarea from "../ui/Textarea.jsx";
import Button from "../ui/Button.jsx";
import ImageUploadField from "../ui/ImageUploadField.jsx";

const emptySpeaker = { name: "", designation: "", bio: "", photoUrl: "" };

// We stop at 20, the same limit as the Zod schema.
const MAX_SPEAKERS = 20;

// Edits a Speakers / Guests section: a list of people.
// One field of one item, set on the newest data. Image uploads use it (see onDataUpdate).
function setItemField(oldData, itemIndex, fieldName, newValue) {
  const newItems = [...oldData.items];
  newItems[itemIndex] = { ...oldData.items[itemIndex], [fieldName]: newValue };
  return { ...oldData, items: newItems };
}

// onDataUpdate is for image uploads: it takes a function (oldData → newData) and runs it on the newest data.
function SpeakersEditor({ section, sectionIndex, errors, errorPath, onDataChange, onDataUpdate, onUploadingChange }) {
  const items = section.data.items;

  function handleItemChange(itemIndex, fieldName, newValue) {
    const newItems = [...items];
    newItems[itemIndex] = { ...items[itemIndex], [fieldName]: newValue };
    onDataChange({ ...section.data, items: newItems });
  }

  function handleAddItem() {
    onDataChange({ ...section.data, items: [...items, { ...emptySpeaker }] });
  }

  function handleRemoveItem(itemIndex) {
    const newItems = items.filter((item, index) => index !== itemIndex);
    onDataChange({ ...section.data, items: newItems });
  }

  const canAddItem = items.length < MAX_SPEAKERS;

  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <p className="text-sm text-slate-500">No speakers yet. An empty section is hidden on the event page.</p>
      )}

      {items.map((speaker, itemIndex) => {
        const idStart = `section-${sectionIndex}-speaker-${itemIndex}`;
        const errorStart = `${errorPath}.data.items.${itemIndex}`;

        return (
          <div key={itemIndex} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <div className="grid gap-3 @md:grid-cols-2">
              <Input
                label="Name"
                id={`${idStart}-name`}
                placeholder="e.g. Priya Sharma"
                value={speaker.name}
                onChange={(event) => handleItemChange(itemIndex, "name", event.target.value)}
                error={errors[`${errorStart}.name`]}
              />
              <Input
                label="Designation (optional)"
                id={`${idStart}-designation`}
                placeholder="e.g. CTO, Acme Labs"
                value={speaker.designation}
                onChange={(event) => handleItemChange(itemIndex, "designation", event.target.value)}
                error={errors[`${errorStart}.designation`]}
              />
            </div>
            <Textarea
              className="mt-3"
              label="Bio (optional)"
              id={`${idStart}-bio`}
              rows={2}
              value={speaker.bio}
              onChange={(event) => handleItemChange(itemIndex, "bio", event.target.value)}
              error={errors[`${errorStart}.bio`]}
            />
            <div className="mt-3">
              <ImageUploadField
                label="Photo (optional)"
                id={`${idStart}-photo`}
                imageUrl={speaker.photoUrl}
                onImageChange={(newUrl) => onDataUpdate((oldData) => setItemField(oldData, itemIndex, "photoUrl", newUrl))}
                onUploadingChange={onUploadingChange}
                error={errors[`${errorStart}.photoUrl`]}
                hint="Without a photo we show the first letter of the name."
              />
            </div>
            <Button variant="secondary" className="mt-3" onClick={() => handleRemoveItem(itemIndex)}>
              Remove speaker
            </Button>
          </div>
        );
      })}

      {canAddItem && (
        <Button variant="secondary" onClick={handleAddItem}>
          + Add speaker
        </Button>
      )}
    </div>
  );
}

export default SpeakersEditor;
