import Spinner from "./Spinner.jsx";

const variantClasses = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-700",
  secondary: "bg-white text-gray-800 border border-gray-300 hover:bg-gray-50",
  danger: "bg-red-600 text-white hover:bg-red-700",
};

// A button with a loading state.
// While isLoading is true the button is disabled, so a double click cannot submit twice.
function Button({
  children,
  variant = "primary",
  type = "button",
  isLoading = false,
  disabled = false,
  className = "",
  ...otherProps
}) {
  const isDisabled = disabled || isLoading;
  const baseClasses =
    "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60";
  const classes = `${baseClasses} ${variantClasses[variant]} ${className}`;

  return (
    <button type={type} disabled={isDisabled} className={classes} {...otherProps}>
      {isLoading && <Spinner size="small" />}
      {children}
    </button>
  );
}

export default Button;
