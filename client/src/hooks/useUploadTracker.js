import { useState } from "react";

// Counts the image uploads still running on a form, so the form can block Save until they finish.
// We count (not true/false) because two images can upload at the same time.
export function useUploadTracker() {
  const [runningUploads, setRunningUploads] = useState(0);

  // Pass this to ImageUploadField as onUploadingChange.
  // Math.max keeps the counter at zero even if an upload calls us twice
  // after it finishes (StrictMode double-invoke, or a re-mount race).
  function handleUploadingChange(isUploading) {
    if (isUploading) {
      setRunningUploads((count) => count + 1);
    } else {
      setRunningUploads((count) => Math.max(0, count - 1));
    }
  }

  const isUploading = runningUploads > 0;

  return { isUploading, handleUploadingChange };
}
