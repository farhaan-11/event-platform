import Button from "./Button.jsx";

// The Save button bar that sticks to the bottom of the setup card, so Save is always in reach.
// It also shows "Unsaved changes" and "Saved".
function SaveBar({ label, onClick, isLoading, disabled = false, hasUnsavedChanges = false, savedMessage = "" }) {
  return (
    <div className="sticky bottom-0 -mx-5 -mb-5 mt-6 flex items-center justify-end gap-4 rounded-b-xl border-t border-slate-200 bg-white/90 px-5 py-4 backdrop-blur sm:-mx-6 sm:-mb-6 sm:px-6">
      {hasUnsavedChanges && <span className="text-sm font-medium text-amber-600">Unsaved changes</span>}
      {savedMessage && <span className="text-sm font-medium text-green-700">{savedMessage}</span>}
      <Button variant="gradient" isLoading={isLoading} disabled={disabled} onClick={onClick}>
        {label}
      </Button>
    </div>
  );
}

export default SaveBar;
