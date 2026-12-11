import { useState } from "react";

// counts running uploads, Save waits until zero
export function useUploadTracker() {
  const [runningUploads, setRunningUploads] = useState(0);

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
