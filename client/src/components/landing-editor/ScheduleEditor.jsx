import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";

const emptyScheduleItem = { time: "", title: "", description: "" };

// Edits a Schedule section: a list of items, each with a time, a title and a description.
function ScheduleEditor({ section, sectionIndex, errors, errorPath, onDataChange }) {
  const items = section.data.items;

  function handleItemChange(itemIndex, fieldName, newValue) {
    const newItems = [...items];
    newItems[itemIndex] = { ...items[itemIndex], [fieldName]: newValue };
    onDataChange({ ...section.data, items: newItems });
  }

  function handleAddItem() {
    onDataChange({ ...section.data, items: [...items, { ...emptyScheduleItem }] });
  }

  function handleRemoveItem(itemIndex) {
    const newItems = items.filter((item, index) => index !== itemIndex);
    onDataChange({ ...section.data, items: newItems });
  }

  // We stop at 30, the same limit as the Zod schema.
  const canAddItem = items.length < 30;

  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <p className="text-sm text-slate-500">
          No items yet. An empty schedule is hidden on the event page.
        </p>
      )}

      {items.map((item, itemIndex) => {
        const idStart = `section-${sectionIndex}-item-${itemIndex}`;
        const errorStart = `${errorPath}.data.items.${itemIndex}`;

        return (
          <div key={itemIndex} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <div className="grid gap-3 @md:grid-cols-[8rem_1fr]">
              <Input
                label="Time"
                id={`${idStart}-time`}
                placeholder="10:00"
                value={item.time}
                onChange={(event) => handleItemChange(itemIndex, "time", event.target.value)}
                error={errors[`${errorStart}.time`]}
              />
              <Input
                label="Title"
                id={`${idStart}-title`}
                placeholder="e.g. Opening talk"
                value={item.title}
                onChange={(event) => handleItemChange(itemIndex, "title", event.target.value)}
                error={errors[`${errorStart}.title`]}
              />
            </div>
            <Input
              className="mt-3"
              label="Description (optional)"
              id={`${idStart}-description`}
              value={item.description}
              onChange={(event) => handleItemChange(itemIndex, "description", event.target.value)}
              error={errors[`${errorStart}.description`]}
            />
            <Button variant="secondary" className="mt-3" onClick={() => handleRemoveItem(itemIndex)}>
              Remove item
            </Button>
          </div>
        );
      })}

      {canAddItem && (
        <Button variant="secondary" onClick={handleAddItem}>
          + Add schedule item
        </Button>
      )}
    </div>
  );
}

export default ScheduleEditor;
