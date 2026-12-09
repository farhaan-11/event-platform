// A text input with a label and an error message under it.
// "id" links the label to the input, so clicking the label focuses the input.
function Input({ label, id, error, className = "", ...otherProps }) {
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
      <input
        id={id}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-md border px-3 py-2 text-sm outline-none disabled:bg-gray-50 disabled:text-gray-500 ${borderClass}`}
        {...otherProps}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default Input;
