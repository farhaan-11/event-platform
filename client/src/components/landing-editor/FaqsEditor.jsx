import Input from "../ui/Input.jsx";
import Textarea from "../ui/Textarea.jsx";
import Button from "../ui/Button.jsx";

const emptyFaq = { question: "", answer: "" };

// We stop at 20, the same limit as the Zod schema.
const MAX_FAQS = 20;

// Edits an FAQs section: a list of questions with their answers.
function FaqsEditor({ section, sectionIndex, errors, errorPath, onDataChange }) {
  const items = section.data.items;

  function handleItemChange(itemIndex, fieldName, newValue) {
    const newItems = [...items];
    newItems[itemIndex] = { ...items[itemIndex], [fieldName]: newValue };
    onDataChange({ ...section.data, items: newItems });
  }

  function handleAddItem() {
    onDataChange({ ...section.data, items: [...items, { ...emptyFaq }] });
  }

  function handleRemoveItem(itemIndex) {
    const newItems = items.filter((item, index) => index !== itemIndex);
    onDataChange({ ...section.data, items: newItems });
  }

  const canAddItem = items.length < MAX_FAQS;

  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <p className="text-sm text-slate-500">No questions yet. An empty section is hidden on the event page.</p>
      )}

      {items.map((faq, itemIndex) => {
        const idStart = `section-${sectionIndex}-faq-${itemIndex}`;
        const errorStart = `${errorPath}.data.items.${itemIndex}`;

        return (
          <div key={itemIndex} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <Input
              label="Question"
              id={`${idStart}-question`}
              placeholder="e.g. Is there parking at the venue?"
              value={faq.question}
              onChange={(event) => handleItemChange(itemIndex, "question", event.target.value)}
              error={errors[`${errorStart}.question`]}
            />
            <Textarea
              className="mt-3"
              label="Answer"
              id={`${idStart}-answer`}
              rows={2}
              value={faq.answer}
              onChange={(event) => handleItemChange(itemIndex, "answer", event.target.value)}
              error={errors[`${errorStart}.answer`]}
            />
            <Button variant="secondary" className="mt-3" onClick={() => handleRemoveItem(itemIndex)}>
              Remove question
            </Button>
          </div>
        );
      })}

      {canAddItem && (
        <Button variant="secondary" onClick={handleAddItem}>
          + Add question
        </Button>
      )}
    </div>
  );
}

export default FaqsEditor;
