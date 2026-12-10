import { useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { ALLOWED_IMAGE_TYPES } from "@app/shared";

// A picker for one image: a dashed box that opens the file chooser, with a preview and an error message.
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

  let borderClass = "border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/40";
  if (error) {
    borderClass = "border-red-400 bg-red-50/40";
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>

      {/* The whole box is a label, so a click anywhere opens the file chooser. */}
      <label
        htmlFor={id}
        className={`flex cursor-pointer items-center gap-3 rounded-lg border border-dashed bg-white p-3 transition ${borderClass}`}
      >
        {previewUrl ? (
          <img src={previewUrl} alt="Preview" className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover" />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
          </span>
        )}

        <span className="min-w-0 flex-1 text-sm">
          <span className="block truncate font-medium text-slate-700">
            {file ? file.name : "Click to upload"}
          </span>
          {hint && <span className="block text-xs text-slate-500">{hint}</span>}
        </span>

        <input
          id={id}
          type="file"
          accept={ALLOWED_IMAGE_TYPES.join(",")}
          onChange={handleChange}
          className="sr-only"
        />
      </label>

      {file && (
        <button
          type="button"
          onClick={() => onFileChange(null)}
          className="mt-1.5 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
        >
          <X className="h-3 w-3" aria-hidden="true" />
          Remove image
        </button>
      )}
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default ImageInput;
