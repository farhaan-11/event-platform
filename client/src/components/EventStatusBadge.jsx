// The small coloured "Draft" / "Published" / "Cancelled" label.
// The dashboard row and the Manage page both use it, so the colours stay the same.

const statusStyles = {
  draft: "bg-gray-100 text-gray-700",
  published: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

const statusLabels = {
  draft: "Draft",
  published: "Published",
  cancelled: "Cancelled",
};

function EventStatusBadge({ status }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[status]}`}>
      {statusLabels[status]}
    </span>
  );
}

export default EventStatusBadge;
