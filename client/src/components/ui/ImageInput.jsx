import { useEffect, useState } from "react";
import { ALLOWED_IMAGE_TYPES } from "@app/shared";

// A file picker for one image, with a small preview and an error message.
// The parent keeps the chosen File and gets it back through onFileChange(file or null).
function ImageInput({ label, id, file, onFileChange, error, hint }) {
  const [previewUrl, setPreviewUrl] = useState("");

  // We make a temporary browser URL to show the chosen file, and free it when the file changes.
  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }

    const temporaryUrl = URL.createObjectURL(file);
    setPreviewUrl(temporaryUrl);

    return () => {
      URL.revokeObjectURL(temporaryUrl);
    };
  }, [file]);

  function handleChange(event) {
    const chosenFile = event.target.files[0];
    if (chosenFile) {
      onFileChange(chosenFile);
    } else {
      onFileChange(null);
    }
    // We clear the input, so choosing the same file again still fires onChange.
    event.target.value = "";
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </label>

      <div className="flex items-center gap-4">
        {previewUrl && (
          <img src={previewUrl} alt="Preview" className="h-16 w-16 rounded-md border object-cover" />
        )}

        <input
          id={id}
          type="file"
          accept={ALLOWED_IMAGE_TYPES.join(",")}
          onChange={handleChange}
          className="text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
        />

        {file && (
          <button
            type="button"
            onClick={() => onFileChange(null)}
            className="text-sm text-gray-500 hover:text-red-600"
          >
            Remove
          </button>
        )}
      </div>

      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default ImageInput;
