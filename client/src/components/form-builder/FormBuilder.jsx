// Step 3 of the setup screen: choose the questions on the registration form, then save.
// Same idea as the Step 2 editor: we edit a draft copy and send it only on Save.

import { useState } from "react";
import { formFieldsSchema, getFieldErrors } from "@app/shared";
import { getErrorMessage, getServerFieldErrors } from "../../api/client.js";
import Button from "../ui/Button.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";
import FormFieldRow from "./FormFieldRow.jsx";
import DynamicForm from "../registration/DynamicForm.jsx";

// The same limit as the Zod schema.
const MAX_FIELDS = 30;

// A new field has no _id. The server gives it one on Save.
const emptyField = { label: "", type: "text", required: false, options: [], key: null, isSystem: false };

// A new field has no _id until Save, but DynamicForm stores answers by id.
// So in the preview we give it a short-lived id like "new-3".
function getPreviewFields(fields) {
  return fields.map((field, fieldIndex) => {
    if (field._id) {
      return field;
    }
    return { ...field, _id: `new-${fieldIndex}` };
  });
}

// The preview only checks the answers. Nothing is sent to the server.
async function handlePreviewSubmit() {}

// onSave gets the checked fields and must return the saved fields from the server.
// It must throw the API error if saving fails.
function FormBuilder({ event, onSave }) {
  const [draftFields, setDraftFields] = useState(event.formFields);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");

  // Every edit goes through here, so we mark the form as changed in one place.
  function changeDraft(newFields) {
    setDraftFields(newFields);
    setHasUnsavedChanges(true);
    setSavedMessage("");
  }

  function handleFieldChange(fieldIndex, newField) {
    const newFields = [...draftFields];
    newFields[fieldIndex] = newField;
    changeDraft(newFields);
  }

  function handleAddField() {
    changeDraft([...draftFields, { ...emptyField }]);
  }

  function handleRemoveField(fieldIndex) {
    const newFields = draftFields.filter((field, index) => index !== fieldIndex);
    // Errors are stored by position, so after a remove they would point at the wrong row.
    setFieldErrors({});
    changeDraft(newFields);
  }

  async function handleSave() {
    setFieldErrors({});
    setFormError("");
    setSavedMessage("");

    // We check in the browser first with the same Zod schema the server uses.
    const result = formFieldsSchema.safeParse({ formFields: draftFields });
    if (!result.success) {
      setFieldErrors(getFieldErrors(result.error));
      setFormError("Please fix the highlighted fields");
      return;
    }

    setIsSaving(true);
    try {
      const savedFields = await onSave(result.data.formFields);
      // We take the server's copy, so new fields get their _id.
      setDraftFields(savedFields);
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

  const canAddField = draftFields.length < MAX_FIELDS;

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        Choose what participants fill in when they register. Full Name and Email are always asked.
      </p>

      {draftFields.map((field, fieldIndex) => (
        <FormFieldRow
          key={field._id || `new-${fieldIndex}`}
          field={field}
          fieldIndex={fieldIndex}
          errors={fieldErrors}
          onChange={(newField) => handleFieldChange(fieldIndex, newField)}
          onRemove={() => handleRemoveField(fieldIndex)}
        />
      ))}

      {fieldErrors.formFields && <p className="text-sm text-red-600">{fieldErrors.formFields}</p>}

      {canAddField && (
        <Button variant="secondary" onClick={handleAddField}>
          + Add field
        </Button>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-gray-200 pt-4">
        <Button isLoading={isSaving} onClick={handleSave}>
          Save form
        </Button>
        {hasUnsavedChanges && <span className="text-sm text-amber-600">Unsaved changes</span>}
        {savedMessage && <span className="text-sm text-green-600">{savedMessage}</span>}
      </div>
      {formError && <ErrorMessage message={formError} />}

      <div className="pt-4">
        <h2 className="mb-1 font-semibold text-gray-800">Preview</h2>
        <p className="mb-3 text-sm text-gray-500">
          This is the form participants will see. Try it: errors show the same way.
        </p>
        <div className="rounded-lg border border-gray-200 p-4">
          <DynamicForm
            formFields={getPreviewFields(draftFields)}
            submitLabel="Try submit"
            onSubmit={handlePreviewSubmit}
            successMessage="Looks good. Nothing was sent, this is only a preview."
          />
        </div>
      </div>
    </div>
  );
}

export default FormBuilder;
