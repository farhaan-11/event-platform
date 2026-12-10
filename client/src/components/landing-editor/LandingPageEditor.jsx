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

  // Every edit goes through here, so we mark the page as changed in one place.
  function changeDraft(newDraft) {
    setDraft(newDraft);
    setHasUnsavedChanges(true);
    setSavedMessage("");
  }

  function handleHeroChange(fieldName, newValue) {
    changeDraft({ ...draft, hero: { ...draft.hero, [fieldName]: newValue } });
  }

  function handleSectionTitleChange(sectionIndex, newTitle) {
    const newSections = [...draft.sections];
    newSections[sectionIndex] = { ...draft.sections[sectionIndex], title: newTitle };
    changeDraft({ ...draft, sections: newSections });
  }

  function handleSectionDataChange(sectionIndex, newData) {
    const newSections = [...draft.sections];
    newSections[sectionIndex] = { ...draft.sections[sectionIndex], data: newData };
    changeDraft({ ...draft, sections: newSections });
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

  return (
    <div className="space-y-8">
      <div className="space-y-6">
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

          return (
            <section key={section._id || sectionIndex} className="rounded-lg border border-gray-200 p-4">
              <p className="mb-2 text-xs font-semibold uppercase text-gray-400">{section.type}</p>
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
              />
            </section>
          );
        })}

        <div className="flex flex-wrap items-center gap-3">
          <Button isLoading={isSaving} onClick={handleSave}>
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
