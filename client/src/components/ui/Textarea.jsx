// A multi-line text box with a label, an optional hint and an error message (same look as Input).
function Textarea({ label, id, error, hint, className = "", rows = 4, ...otherProps }) {
  let borderClass = "border-gray-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20";
  if (error) {
    borderClass = "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20";
  }

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 ${borderClass}`}
        {...otherProps}
      />
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
      {!error && hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export default Textarea;
