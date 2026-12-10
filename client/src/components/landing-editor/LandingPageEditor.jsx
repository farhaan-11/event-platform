// Step 2 of the setup screen: edit the page heading and each section, then save.
// The preview below uses the same LandingPage as the public page (D20),
// and it shows the unsaved changes while the organizer types.

import { useState } from "react";
import { landingPageSchema, getFieldErrors } from "@app/shared";
import { getErrorMessage, getServerFieldErrors } from "../../api/client.js";
import LandingPage from "../landing/LandingPage.jsx";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";
import AboutEditor from "./AboutEditor.jsx";
import ScheduleEditor from "./ScheduleEditor.jsx";
import SpeakersEditor from "./SpeakersEditor.jsx";
import SponsorsEditor from "./SponsorsEditor.jsx";
import VenueEditor from "./VenueEditor.jsx";
import FaqsEditor from "./FaqsEditor.jsx";
import ContactEditor from "./ContactEditor.jsx";
import ThemeEditor from "./ThemeEditor.jsx";
import { useUploadTracker } from "../../hooks/useUploadTracker.js";
import { createSection, getMissingSectionTypes, getSectionTypeLabel } from "./sectionTypes.js";

// Section type → the inputs that edit it. Same idea as sectionComponents in LandingPage.
const sectionEditors = {
  about: AboutEditor,
  schedule: ScheduleEditor,
  speakers: SpeakersEditor,
  sponsors: SponsorsEditor,
  venue: VenueEditor,
  faqs: FaqsEditor,
  contact: ContactEditor,
};

// onSave gets the checked landing page and must return the saved page from the server.
// It must throw the API error if saving fails.
function LandingPageEditor({ event, onSave }) {
  // draft = the organizer's working copy. The saved event changes only on Save.
  const [draft, setDraft] = useState(event.landingPage);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const { isUploading, handleUploadingChange } = useUploadTracker();

  // Every edit goes through here, so we mark the page as changed in one place.
  function changeDraft(newDraft) {
    setDraft(newDraft);
    setHasUnsavedChanges(true);
    setSavedMessage("");
  }

  function handleThemeChange(newTheme) {
    changeDraft({ ...draft, theme: newTheme });
  }

  function handleHeroChange(fieldName, newValue) {
    changeDraft({ ...draft, hero: { ...draft.hero, [fieldName]: newValue } });
  }

  function handleSectionTitleChange(sectionIndex, newTitle) {
    const newSections = [...draft.sections];
    newSections[sectionIndex] = { ...draft.sections[sectionIndex], title: newTitle };
    changeDraft({ ...draft, sections: newSections });
  }

  // Image uploads finish later, maybe several at once. Each one must start from the
  // NEWEST draft, else it would undo the others. So we use setDraft(currentDraft => ...),
  // and we find the section by its key, because its position may have changed meanwhile.
  function handleSectionDataUpdate(sectionKey, updateData) {
    setDraft((currentDraft) => {
      const newSections = currentDraft.sections.map((section) => {
        const key = section._id || section.clientKey;
        if (key !== sectionKey) {
          return section;
        }
        return { ...section, data: updateData(section.data) };
      });
      return { ...currentDraft, sections: newSections };
    });
    setHasUnsavedChanges(true);
    setSavedMessage("");
  }

  function handleSectionDataChange(sectionIndex, newData) {
    const newSections = [...draft.sections];
    newSections[sectionIndex] = { ...draft.sections[sectionIndex], data: newData };
    changeDraft({ ...draft, sections: newSections });
  }

  // Errors are saved by position (e.g. "sections.2.title"). After a move or a remove,
  // that position holds another section, so we clear the old errors.
  function clearErrors() {
    setFieldErrors({});
    setFormError("");
  }

  // direction is -1 (up) or +1 (down). We swap the section with its neighbour.
  function handleMoveSection(sectionIndex, direction) {
    const otherIndex = sectionIndex + direction;
    if (otherIndex < 0 || otherIndex >= draft.sections.length) {
      return;
    }

    const newSections = [...draft.sections];
    newSections[sectionIndex] = draft.sections[otherIndex];
    newSections[otherIndex] = draft.sections[sectionIndex];
    clearErrors();
    changeDraft({ ...draft, sections: newSections });
  }

  function handleRemoveSection(sectionIndex) {
    const section = draft.sections[sectionIndex];
    const isSure = window.confirm(`Remove "${section.title}"? Its content is lost when you save.`);
    if (!isSure) {
      return;
    }

    const newSections = draft.sections.filter((oldSection, index) => index !== sectionIndex);
    clearErrors();
    changeDraft({ ...draft, sections: newSections });
  }

  // A new section goes at the end. The organizer can move it up after.
  function handleAddSection(changeEvent) {
    const type = changeEvent.target.value;
    if (!type) {
      return;
    }
    changeDraft({ ...draft, sections: [...draft.sections, createSection(type)] });
  }

  async function handleSave() {
    setFieldErrors({});
    setFormError("");
    setSavedMessage("");

    // We check in the browser first with the same Zod schema the server uses.
    const result = landingPageSchema.safeParse(draft);
    if (!result.success) {
      setFieldErrors(getFieldErrors(result.error));
      setFormError("Please fix the highlighted fields");
      return;
    }

    setIsSaving(true);
    try {
      const savedLandingPage = await onSave(result.data);
      // We take the server's copy, so the draft has the saved values (trimmed, new ids).
      setDraft(savedLandingPage);
      setHasUnsavedChanges(false);
      setSavedMessage("Saved");
    } catch (error) {
      const serverFieldErrors = getServerFieldErrors(error);
      if (serverFieldErrors) {
        setFieldErrors(serverFieldErrors);
      }
      setFormError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  // The preview gets the saved event with the draft page, so it shows changes before Save.
  const previewEvent = { ...event, landingPage: draft };

  // Only types that are not on the page yet can be added (D15).
  const missingSectionTypes = getMissingSectionTypes(draft.sections);
  const lastSectionIndex = draft.sections.length - 1;

  return (
    <div className="space-y-8">
      <div className="space-y-6">
        <section className="rounded-lg border border-gray-200 p-4">
          <h2 className="mb-3 font-semibold text-gray-800">Page look</h2>
          <ThemeEditor theme={draft.theme} errors={fieldErrors} onThemeChange={handleThemeChange} />
        </section>

        <section className="rounded-lg border border-gray-200 p-4">
          <h2 className="mb-3 font-semibold text-gray-800">Top of the page</h2>
          <div className="space-y-3">
            <Input
              label="Page heading"
              id="hero-heading"
              value={draft.hero.heading}
              onChange={(changeEvent) => handleHeroChange("heading", changeEvent.target.value)}
              error={fieldErrors["hero.heading"]}
            />
            <Input
              label="Subheading (optional)"
              id="hero-subheading"
              placeholder="e.g. A day of talks and workshops"
              value={draft.hero.subheading}
              onChange={(changeEvent) => handleHeroChange("subheading", changeEvent.target.value)}
              error={fieldErrors["hero.subheading"]}
            />
            <p className="text-sm text-gray-500">
              The banner, logo, date and place come from Step 1.
            </p>
          </div>
        </section>

        {draft.sections.map((section, sectionIndex) => {
          const SectionEditor = sectionEditors[section.type];
          // We skip a type this editor does not know yet, so the screen never breaks.
          if (!SectionEditor) {
            return null;
          }

          const errorPath = `sections.${sectionIndex}`;

          // A saved section has an _id. A new one has a clientKey until it is saved.
          const sectionKey = section._id || section.clientKey;

          return (
            <section key={sectionKey} className="rounded-lg border border-gray-200 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase text-gray-400">
                  {getSectionTypeLabel(section.type)}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    className="px-3 py-1"
                    aria-label={`Move ${section.title} up`}
                    disabled={sectionIndex === 0}
                    onClick={() => handleMoveSection(sectionIndex, -1)}
                  >
                    ↑
                  </Button>
                  <Button
                    variant="secondary"
                    className="px-3 py-1"
                    aria-label={`Move ${section.title} down`}
                    disabled={sectionIndex === lastSectionIndex}
                    onClick={() => handleMoveSection(sectionIndex, 1)}
                  >
                    ↓
                  </Button>
                  <Button
                    variant="secondary"
                    className="px-3 py-1"
                    onClick={() => handleRemoveSection(sectionIndex)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
              <Input
                className="mb-3"
                label="Section title"
                id={`section-${sectionIndex}-title`}
                value={section.title}
                onChange={(changeEvent) =>
                  handleSectionTitleChange(sectionIndex, changeEvent.target.value)
                }
                error={fieldErrors[`${errorPath}.title`]}
              />
              <SectionEditor
                section={section}
                sectionIndex={sectionIndex}
                errors={fieldErrors}
                errorPath={errorPath}
                onDataChange={(newData) => handleSectionDataChange(sectionIndex, newData)}
                onDataUpdate={(updateData) => handleSectionDataUpdate(sectionKey, updateData)}
                onUploadingChange={handleUploadingChange}
              />
            </section>
          );
        })}

        {draft.sections.length === 0 && (
          <p className="text-sm text-gray-500">
            No sections yet. The page shows only the top part and the registration form.
          </p>
        )}

        {missingSectionTypes.length > 0 && (
          <div>
            <label htmlFor="add-section" className="mb-1 block text-sm font-medium text-gray-700">
              Add a section
            </label>
            {/* value stays "", so the list goes back to "Choose…" after each add. */}
            <select
              id="add-section"
              value=""
              onChange={handleAddSection}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm sm:w-auto"
            >
              <option value="">Choose a section…</option>
              {missingSectionTypes.map((sectionOption) => (
                <option key={sectionOption.type} value={sectionOption.type}>
                  {sectionOption.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {/* We wait for uploads to finish, else the new image URL would not be saved. */}
          <Button isLoading={isSaving} disabled={isUploading} onClick={handleSave}>
            Save landing page
          </Button>
          {hasUnsavedChanges && <span className="text-sm text-amber-600">Unsaved changes</span>}
          {savedMessage && <span className="text-sm text-green-600">{savedMessage}</span>}
        </div>
        {formError && <ErrorMessage message={formError} />}
      </div>

      <div>
        <h2 className="mb-2 font-semibold text-gray-800">Preview</h2>
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <LandingPage event={previewEvent} />
        </div>
      </div>
    </div>
  );
}

export default LandingPageEditor;
