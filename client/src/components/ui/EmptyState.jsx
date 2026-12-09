// Shown when a list has nothing in it yet, e.g. "No events yet".
// "action" is optional, e.g. a "Create event" button.
function EmptyState({ title, message, action }) {
  return (
    <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
      <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
      {message && <p className="mt-1 text-sm text-gray-500">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default EmptyState;
