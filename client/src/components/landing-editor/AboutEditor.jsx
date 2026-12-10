import Textarea from "../ui/Textarea.jsx";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";
import ImageUploadField from "../ui/ImageUploadField.jsx";

// Edits an About section: the main text and the list of highlights.
// errorPath is like "sections.0", so the content error is errors["sections.0.data.content"].
// onDataUpdate is for image uploads: it takes a function (oldData → newData) and runs it on the newest data.
function AboutEditor({ section, sectionIndex, errors, errorPath, onDataChange, onDataUpdate, onUploadingChange }) {
  const data = section.data;

  function handleContentChange(event) {
    onDataChange({ ...data, content: event.target.value });
  }

  function handleHighlightChange(highlightIndex, newText) {
    const newHighlights = [...data.highlights];
    newHighlights[highlightIndex] = newText;
    onDataChange({ ...data, highlights: newHighlights });
  }

  function handleAddHighlight() {
    onDataChange({ ...data, highlights: [...data.highlights, ""] });
  }

  function handleRemoveHighlight(highlightIndex) {
    const newHighlights = data.highlights.filter((highlight, index) => index !== highlightIndex);
    onDataChange({ ...data, highlights: newHighlights });
  }

  // We stop at 10, the same limit as the Zod schema.
  const canAddHighlight = data.highlights.length < 10;

  return (
    <div className="space-y-3">
      <Textarea
        label="About text"
        id={`section-${sectionIndex}-content`}
        rows={5}
        value={data.content}
        onChange={handleContentChange}
        error={errors[`${errorPath}.data.content`]}
      />

      <ImageUploadField
        label="Image (optional)"
        id={`section-${sectionIndex}-image`}
        imageUrl={data.imageUrl}
        onImageChange={(newUrl) => onDataUpdate((oldData) => ({ ...oldData, imageUrl: newUrl }))}
        onUploadingChange={onUploadingChange}
        error={errors[`${errorPath}.data.imageUrl`]}
        hint="Shown above the About text."
      />

      <div>
        <p className="mb-1 text-sm font-medium text-slate-700">Highlights</p>
        <div className="space-y-2">
          {data.highlights.map((highlight, highlightIndex) => (
            <div key={highlightIndex} className="flex items-start gap-2">
              <Input
                className="flex-1"
                id={`section-${sectionIndex}-highlight-${highlightIndex}`}
                aria-label={`Highlight ${highlightIndex + 1}`}
                placeholder="e.g. Free lunch for everyone"
                value={highlight}
                onChange={(event) => handleHighlightChange(highlightIndex, event.target.value)}
                error={errors[`${errorPath}.data.highlights.${highlightIndex}`]}
              />
              <Button variant="secondary" onClick={() => handleRemoveHighlight(highlightIndex)}>
                Remove
              </Button>
            </div>
          ))}
        </div>
        {canAddHighlight && (
          <Button variant="secondary" className="mt-2" onClick={handleAddHighlight}>
            + Add highlight
          </Button>
        )}
      </div>
    </div>
  );
}

export default AboutEditor;
