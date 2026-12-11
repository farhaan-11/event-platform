import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { ALLOWED_IMAGE_TYPES } from "@app/shared";
import { uploadImage } from "../../api/uploads.js";
import { getErrorMessage } from "../../api/client.js";
import { getImageFileError } from "../../utils/imageFile.js";
import Spinner from "./Spinner.jsx";

function ImageUploadField({ label, id, imageUrl, onImageChange, onUploadingChange, error, hint }) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  async function handleFileChange(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    const fileError = getImageFileError(file);
    if (fileError) {
      setUploadError(fileError);
      return;
    }

    setUploadError("");
    setIsUploading(true);
    onUploadingChange(true);

    try {
      const url = await uploadImage(file);
      if (isMountedRef.current) {
        onImageChange(url);
      }
    } catch (uploadFailure) {
      if (isMountedRef.current) {
        setUploadError(getErrorMessage(uploadFailure));
      }
    } finally {
      if (isMountedRef.current) {
        setIsUploading(false);
      }
      onUploadingChange(false);
    }
  }

  function handleRemove() {
    setUploadError("");
    onImageChange("");
  }

  const shownError = uploadError || error;

  let borderClass = "border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/40";
  if (shownError) {
    borderClass = "border-red-400 bg-red-50/40";
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>

      <label
        htmlFor={id}
        className={`flex cursor-pointer items-center gap-3 rounded-lg border border-dashed bg-white p-3 transition ${borderClass}`}
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover" />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
          </span>
        )}

        <span className="min-w-0 flex-1 text-sm">
          {isUploading ? (
            <span className="flex items-center gap-2 font-medium text-slate-600">
              <Spinner size="small" /> Uploading…
            </span>
          ) : (
            <span className="block font-medium text-slate-700">{imageUrl ? "Change image" : "Click to upload"}</span>
          )}
          {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
        </span>

        <input
          id={id}
          type="file"
          accept={ALLOWED_IMAGE_TYPES.join(",")}
          disabled={isUploading}
          onChange={handleFileChange}
          className="sr-only"
        />
      </label>

      {imageUrl && !isUploading && (
        <button
          type="button"
          onClick={handleRemove}
          className="mt-1.5 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
        >
          <X className="h-3 w-3" aria-hidden="true" />
          Remove image
        </button>
      )}
      {shownError && <p className="mt-1.5 text-sm text-red-600">{shownError}</p>}
    </div>
  );
}

export default ImageUploadField;
