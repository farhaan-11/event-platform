import { Link } from "react-router";
import { formatDateTime } from "../utils/dateTime.js";
import EventStatusBadge from "./EventStatusBadge.jsx";

// One event in the dashboard list. Clicking it opens the event's Manage page,
// where the organizer sees participants and can go on to edit the event.
function EventRow({ event }) {
  return (
    <Link
      to={`/events/${event.id}/manage`}
      className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4 hover:border-indigo-300 hover:bg-indigo-50"
    >
      <div className="min-w-0">
        <h3 className="truncate font-semibold text-gray-800">{event.name}</h3>
        <p className="mt-1 text-sm text-gray-500">{formatDateTime(event.startAt)}</p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <EventStatusBadge status={event.status} />
        <span className="text-xs text-gray-500">
          {event.registeredCount} / {event.maxRegistrations} registered
        </span>
      </div>
    </Link>
  );
}

export default EventRow;
