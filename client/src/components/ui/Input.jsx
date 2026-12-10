import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// A text input with a label, an optional icon, an optional hint and an error message under it.
// "id" links the label to the input, so clicking the label focuses the input.
// "icon" is a lucide icon component shown inside the box on the left.
// "hint" is small helper text, e.g. "At least 8 characters". An error replaces it.
// A password input gets a show / hide button on the right.
function Input({ label, id, error, hint, icon: Icon, type = "text", className = "", ...otherProps }) {
  const [isPasswordShown, setIsPasswordShown] = useState(false);

  const isPassword = type === "password";
  let inputType = type;
  if (isPassword && isPasswordShown) {
    inputType = "text";
  }

  let borderClass = "border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10";
  if (error) {
    borderClass = "border-red-500 focus:border-red-500 focus:ring-4 focus:ring-red-500/10";
  }

  let paddingLeftClass = "pl-3.5";
  if (Icon) {
    paddingLeftClass = "pl-10";
  }
  let paddingRightClass = "pr-3.5";
  if (isPassword) {
    paddingRightClass = "pr-10";
  }

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        )}

        <input
          id={id}
          type={inputType}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-lg border bg-white py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 disabled:bg-slate-50 disabled:text-slate-500 ${paddingLeftClass} ${paddingRightClass} ${borderClass}`}
          {...otherProps}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setIsPasswordShown(!isPasswordShown)}
            aria-label={isPasswordShown ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            {isPasswordShown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>

      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
      {!error && hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export default Input;
