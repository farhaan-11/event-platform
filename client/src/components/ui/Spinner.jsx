const sizeClasses = {
  small: "h-4 w-4 border-2",
  medium: "h-8 w-8 border-4",
};

// A spinning circle that shows something is loading.
function Spinner({ size = "medium" }) {
  const classes = `inline-block animate-spin rounded-full border-current border-t-transparent ${sizeClasses[size]}`;

  return <span className={classes} role="status" aria-label="Loading" />;
}

export default Spinner;
