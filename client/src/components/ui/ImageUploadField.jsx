import { useEffect, useRef, useState } from "react";
import { ALLOWED_IMAGE_TYPES } from "@app/shared";
import { uploadImage } from "../../api/uploads.js";
import { getErrorMessage } from "../../api/client.js";
import { getImageFileError } from "../../utils/imageFile.js";
import Spinner from "./Spinner.jsx";

// An image field that uploads at once: choose a file → it goes to S3 → we keep its URL.
// The parent saves only the URL (e.g. bannerUrl) with its own Save button.
// onUploadingChange(true / false) lets the parent block Save while a file is still uploading.
// The upload finishes later, so onImageChange must update the parent's NEWEST state
// (setState(current => ...)), else it would undo what was typed meanwhile.
function ImageUploadField({ label, id, imageUrl, onImageChange, onUploadingChange, error, hint }) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // If this field is removed while uploading (e.g. its speaker is removed),
  // we must not write the URL into another item. This flag tells us it is gone.
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  async function handleFileChange(event) {
    const file = event.target.files[0];
    // We clear the input, so choosing the same file again still fires onChange.
    event.target.value = "";
    if (!file) {
      return;
    }

    // We check type and size in the browser first, so a wrong file is never sent.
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
      // The parent still needs to know the upload is over, even if this field is gone.
      onUploadingChange(false);
    }
  }

  function handleRemove() {
    setUploadError("");
    onImageChange("");
  }

  // Our own upload error first, then an error from the form (e.g. from the server).
  const shownError = uploadError || error;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-4">
        {imageUrl && (
          <img src={imageUrl} alt="" className="h-16 w-16 rounded-md border border-gray-200 object-cover" />
        )}

        <input
          id={id}
          type="file"
          accept={ALLOWED_IMAGE_TYPES.join(",")}
          disabled={isUploading}
          onChange={handleFileChange}
          className="text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
        />

        {isUploading && (
          <span className="flex items-center gap-2 text-sm text-gray-500">
            <Spinner size="small" /> Uploading…
          </span>
        )}

        {imageUrl && !isUploading && (
          <button type="button" onClick={handleRemove} className="text-sm text-gray-500 hover:text-red-600">
            Remove
          </button>
        )}
      </div>

      {hint && !shownError && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {shownError && <p className="mt-1 text-sm text-red-600">{shownError}</p>}
    </div>
  );
}

export default ImageUploadField;
