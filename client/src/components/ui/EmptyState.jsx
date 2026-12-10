// Shown when a list has nothing in it yet, e.g. "No events yet".
// "icon" (optional) is a lucide icon component. "action" is optional, e.g. a "Create event" button.
function EmptyState({ title, message, action, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      {Icon && (
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      {message && <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default EmptyState;
