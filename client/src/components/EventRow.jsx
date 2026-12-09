import { Link } from "react-router";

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

// "20 Dec 2026, 10:00 am". The browser shows the time in the user's own time zone (IST for us).
function formatDateTime(isoDate) {
  return new Date(isoDate).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// One event in the dashboard list. Clicking it opens the setup screen to edit it.
function EventRow({ event }) {
  return (
    <Link
      to={`/events/${event.id}/setup`}
      className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4 hover:border-indigo-300 hover:bg-indigo-50"
    >
      <div className="min-w-0">
        <h3 className="truncate font-semibold text-gray-800">{event.name}</h3>
        <p className="mt-1 text-sm text-gray-500">{formatDateTime(event.startAt)}</p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[event.status]}`}>
          {statusLabels[event.status]}
        </span>
        <span className="text-xs text-gray-500">
          {event.registeredCount} / {event.maxRegistrations} registered
        </span>
      </div>
    </Link>
  );
}

export default EventRow;
