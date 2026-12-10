// Step 2 of the setup screen: edit the page heading and each section, then save.
// The preview below uses the same LandingPage as the public page (D20),
// and it shows the unsaved changes while the organizer types.

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  ChevronDown,
  CircleHelp,
  Handshake,
  Info,
  MapPin,
  Mic,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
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

// Section type → its icon on the section card.
const sectionIcons = {
  about: Info,
  schedule: CalendarClock,
  speakers: Mic,
  sponsors: Handshake,
  venue: MapPin,
  faqs: CircleHelp,
  contact: Phone,
};

// A small round icon button for move up, move down and remove.
function IconButton({ label, icon: Icon, onClick, disabled = false, isDanger = false }) {
  let colorClasses = "text-slate-500 hover:bg-slate-100 hover:text-slate-800";
  if (isDanger) {
    colorClasses = "text-slate-500 hover:bg-red-50 hover:text-red-600";
  }

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-lg p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${colorClasses}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

// A white card with a title, used for "Page look" and "Top of the page".
function EditorCard({ title, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <h3 className="mb-4 text-sm font-semibold text-slate-900">{title}</h3>
      <div className="@container">{children}</div>
    </section>
  );
}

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
  // Only one section card is open at a time, so a long page stays short on screen.
  const [openSectionKey, setOpenSectionKey] = useState(null);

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

  // A new section goes at the end and opens at once. The organizer can move it up after.
  function handleAddSection(type) {
    const newSection = createSection(type);
    changeDraft({ ...draft, sections: [...draft.sections, newSection] });
    setOpenSectionKey(newSection.clientKey);
  }

  // Opening a section that is already open closes it.
  function handleToggleSection(sectionKey) {
    if (openSectionKey === sectionKey) {
      setOpenSectionKey(null);
    } else {
      setOpenSectionKey(sectionKey);
    }
  }

  // True if any error belongs to this section (its title or its content).
  function sectionHasError(sectionIndex) {
    const errorStart = `sections.${sectionIndex}.`;
    return Object.keys(fieldErrors).some((errorName) => errorName.startsWith(errorStart));
  }

  async function handleSave() {
    setFieldErrors({});
    setFormError("");
    setSavedMessage("");

    // We check in the browser first with the same Zod schema the server uses.
    const result = landingPageSchema.safeParse(draft);
    if (!result.success) {
      const errors = getFieldErrors(result.error);
      setFieldErrors(errors);
      setFormError("Please fix the highlighted fields");

      // We open the first section with a problem, so the organizer sees it at once.
      const brokenIndex = draft.sections.findIndex((section, index) =>
        Object.keys(errors).some((errorName) => errorName.startsWith(`sections.${index}.`))
      );
      if (brokenIndex >= 0) {
        const brokenSection = draft.sections[brokenIndex];
        setOpenSectionKey(brokenSection._id || brokenSection.clientKey);
      }
      return;
    }

    setIsSaving(true);
    try {
      const savedLandingPage = await onSave(result.data);
      // We take the server's copy, so the draft has the saved values (trimmed, new ids).
      // Saved sections get new ids, so we keep the same card open by its position.
      const openIndex = draft.sections.findIndex((section) => (section._id || section.clientKey) === openSectionKey);
      setDraft(savedLandingPage);
      if (openIndex >= 0 && savedLandingPage.sections[openIndex]) {
        setOpenSectionKey(savedLandingPage.sections[openIndex]._id);
      }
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
    <div>
      <div className="space-y-6">
        <EditorCard title="Page look">
          <ThemeEditor theme={draft.theme} errors={fieldErrors} onThemeChange={handleThemeChange} />
        </EditorCard>

        <EditorCard title="Top of the page">
          <div className="grid gap-4 @lg:grid-cols-2">
            <Input
              label="Page heading"
              id="hero-heading"
              maxLength={150}
              value={draft.hero.heading}
              onChange={(changeEvent) => handleHeroChange("heading", changeEvent.target.value)}
              error={fieldErrors["hero.heading"]}
            />
            <Input
              label="Subheading (optional)"
              id="hero-subheading"
              maxLength={300}
              placeholder="e.g. A day of talks and workshops"
              value={draft.hero.subheading}
              onChange={(changeEvent) => handleHeroChange("subheading", changeEvent.target.value)}
              error={fieldErrors["hero.subheading"]}
            />
          </div>
          <p className="mt-3 text-xs text-slate-500">The banner, logo, date and place come from the Details step.</p>
        </EditorCard>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Sections <span className="font-normal text-slate-500">({draft.sections.length} of 7)</span>
          </h3>

          <div className="space-y-3">
            {draft.sections.map((section, sectionIndex) => {
              const SectionEditor = sectionEditors[section.type];
              // We skip a type this editor does not know yet, so the screen never breaks.
              if (!SectionEditor) {
                return null;
              }

              const errorPath = `sections.${sectionIndex}`;
              // A saved section has an _id. A new one has a clientKey until it is saved.
              const sectionKey = section._id || section.clientKey;
              const isOpen = openSectionKey === sectionKey;
              const hasError = sectionHasError(sectionIndex);
              const SectionIcon = sectionIcons[section.type];

              let borderClass = "border-slate-200";
              if (hasError) {
                borderClass = "border-red-300";
              }

              return (
                <section key={sectionKey} className={`rounded-xl border bg-white shadow-sm ${borderClass}`}>
                  <div className="flex items-center gap-2 p-2 sm:p-3">
                    <button
                      type="button"
                      onClick={() => handleToggleSection(sectionKey)}
                      aria-expanded={isOpen}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 text-left hover:bg-slate-50"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <SectionIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-medium uppercase tracking-wide text-slate-400">
                          {getSectionTypeLabel(section.type)}
                        </span>
                        <span className="block truncate text-sm font-semibold text-slate-900">{section.title}</span>
                      </span>
                      {hasError && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Fix errors</span>}
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>

                    <div className="flex shrink-0">
                      <IconButton
                        label={`Move ${section.title} up`}
                        icon={ArrowUp}
                        disabled={sectionIndex === 0}
                        onClick={() => handleMoveSection(sectionIndex, -1)}
                      />
                      <IconButton
                        label={`Move ${section.title} down`}
                        icon={ArrowDown}
                        disabled={sectionIndex === lastSectionIndex}
                        onClick={() => handleMoveSection(sectionIndex, 1)}
                      />
                      <IconButton
                        label={`Remove ${section.title}`}
                        icon={Trash2}
                        isDanger
                        onClick={() => handleRemoveSection(sectionIndex)}
                      />
                    </div>
                  </div>

                  {isOpen && (
                    <div className="@container space-y-4 border-t border-slate-100 p-4 sm:p-5">
                      <Input
                        label="Section title"
                        id={`section-${sectionIndex}-title`}
                        maxLength={100}
                        value={section.title}
                        onChange={(changeEvent) => handleSectionTitleChange(sectionIndex, changeEvent.target.value)}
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
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {draft.sections.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white py-8 text-center text-sm text-slate-500">
              No sections yet. The page shows only the top part and the registration form.
            </p>
          )}

          {missingSectionTypes.length > 0 ? (
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">Add a section</p>
              <div className="flex flex-wrap gap-2">
                {missingSectionTypes.map((sectionOption) => {
                  const OptionIcon = sectionIcons[sectionOption.type];
                  return (
                    <button
                      key={sectionOption.type}
                      type="button"
                      onClick={() => handleAddSection(sectionOption.type)}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <OptionIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {sectionOption.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-xs text-slate-500">All 7 section types are on the page. Remove one to add it again later.</p>
          )}
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Live preview</h3>
          {/* A browser frame around the page, so it looks like the real thing. The frame scrolls, the page stays short. */}
          <div className="overflow-hidden rounded-xl border border-slate-300 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
              <span className="ml-3 truncate rounded-md bg-white px-3 py-1 text-xs text-slate-500">
                /event/{event.slug}
              </span>
            </div>
            <div className="max-h-[720px] overflow-y-auto">
              <LandingPage event={previewEvent} />
            </div>
          </div>
        </div>
      </div>

      {formError && (
        <div className="mt-6">
          <ErrorMessage message={formError} />
        </div>
      )}

      {/* The save bar sticks to the bottom of the screen, so Save is always in reach. */}
      <div className="sticky bottom-0 -mx-5 -mb-5 mt-6 flex items-center justify-end gap-4 rounded-b-xl border-t border-slate-200 bg-white/90 px-5 py-4 backdrop-blur sm:-mx-6 sm:-mb-6 sm:px-6">
        {hasUnsavedChanges && <span className="text-sm font-medium text-amber-600">Unsaved changes</span>}
        {savedMessage && <span className="text-sm font-medium text-green-700">{savedMessage}</span>}
        {/* We wait for uploads to finish, else the new image URL would not be saved. */}
        <Button variant="gradient" isLoading={isSaving} disabled={isUploading} onClick={handleSave}>
          Save landing page
        </Button>
      </div>
    </div>
  );
}

export default LandingPageEditor;
