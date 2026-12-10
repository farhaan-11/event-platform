import Spinner from "./Spinner.jsx";

const variantClasses = {
  primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
  secondary: "border border-gray-300 bg-white text-gray-700 shadow-sm hover:bg-gray-50",
  danger: "bg-red-600 text-white shadow-sm hover:bg-red-700",
  ghost: "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
  gradient:
    "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30 hover:from-indigo-700 hover:to-violet-700",
};

const sizeClasses = {
  medium: "min-h-10 px-4 py-2 text-sm",
  small: "min-h-8 px-3 py-1.5 text-xs",
};

// A button with a loading state.
// While isLoading is true the button is disabled, so a double click cannot submit twice.
function Button({
  children,
  variant = "primary",
  size = "medium",
  type = "button",
  isLoading = false,
  disabled = false,
  className = "",
  ...otherProps
}) {
  const isDisabled = disabled || isLoading;
  const baseClasses =
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60";
  const classes = `${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`;

  return (
    <button type={type} disabled={isDisabled} className={classes} {...otherProps}>
      {isLoading && <Spinner size="small" />}
      {children}
    </button>
  );
}

export default Button;
