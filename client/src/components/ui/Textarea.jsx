// A multi-line text box with a label and an error message under it (same look as Input).
function Textarea({ label, id, error, className = "", rows = 4, ...otherProps }) {
  let borderClass = "border-gray-300 focus:border-indigo-500";
  if (error) {
    borderClass = "border-red-500 focus:border-red-500";
  }

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-md border px-3 py-2 text-sm outline-none ${borderClass}`}
        {...otherProps}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default Textarea;
