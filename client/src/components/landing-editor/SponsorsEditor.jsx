import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";

// logoUrl stays empty here. The logo upload comes in C9.4.
const emptySponsor = { name: "", logoUrl: "", website: "" };

// We stop at 20, the same limit as the Zod schema.
const MAX_SPONSORS = 20;

// Edits a Sponsors section: a list of sponsor names and websites.
function SponsorsEditor({ section, sectionIndex, errors, errorPath, onDataChange }) {
  const items = section.data.items;

  function handleItemChange(itemIndex, fieldName, newValue) {
    const newItems = [...items];
    newItems[itemIndex] = { ...items[itemIndex], [fieldName]: newValue };
    onDataChange({ ...section.data, items: newItems });
  }

  function handleAddItem() {
    onDataChange({ ...section.data, items: [...items, { ...emptySponsor }] });
  }

  function handleRemoveItem(itemIndex) {
    const newItems = items.filter((item, index) => index !== itemIndex);
    onDataChange({ ...section.data, items: newItems });
  }

  const canAddItem = items.length < MAX_SPONSORS;

  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <p className="text-sm text-gray-500">No sponsors yet. An empty section is hidden on the event page.</p>
      )}

      {items.map((sponsor, itemIndex) => {
        const idStart = `section-${sectionIndex}-sponsor-${itemIndex}`;
        const errorStart = `${errorPath}.data.items.${itemIndex}`;

        return (
          <div key={itemIndex} className="rounded-md border border-gray-200 p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Name"
                id={`${idStart}-name`}
                placeholder="e.g. Acme Labs"
                value={sponsor.name}
                onChange={(event) => handleItemChange(itemIndex, "name", event.target.value)}
                error={errors[`${errorStart}.name`]}
              />
              <Input
                label="Website (optional)"
                id={`${idStart}-website`}
                type="url"
                placeholder="https://example.com"
                value={sponsor.website}
                onChange={(event) => handleItemChange(itemIndex, "website", event.target.value)}
                error={errors[`${errorStart}.website`]}
              />
            </div>
            <Button variant="secondary" className="mt-3" onClick={() => handleRemoveItem(itemIndex)}>
              Remove sponsor
            </Button>
          </div>
        );
      })}

      {canAddItem && (
        <Button variant="secondary" onClick={handleAddItem}>
          + Add sponsor
        </Button>
      )}
    </div>
  );
}

export default SponsorsEditor;
