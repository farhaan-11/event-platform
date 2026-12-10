import { Link } from "react-router";
import { CalendarDays, Globe, MapPin, Pencil, Users } from "lucide-react";
import { formatDateTime } from "../utils/dateTime.js";
import EventStatusBadge from "./EventStatusBadge.jsx";
import Button from "./ui/Button.jsx";

// The place line: "Online", the city, or nothing when an offline event has no city yet.
function PlaceLine({ event }) {
  if (event.mode === "online") {
    return (
      <p className="flex items-center gap-2 text-sm text-slate-500">
        <Globe className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        Online event
      </p>
    );
  }

  if (event.city) {
    return (
      <p className="flex items-center gap-2 text-sm text-slate-500">
        <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <span className="truncate">{event.city}</span>
      </p>
    );
  }

  return null;
}

// A bar that shows how many seats are taken. It turns red when the event is full.
function SeatsBar({ registeredCount, maxRegistrations }) {
  if (!maxRegistrations) {
    return null;
  }

  const percent = Math.min(100, Math.round((registeredCount / maxRegistrations) * 100));
  let barClass = "bg-indigo-500";
  if (percent >= 100) {
    barClass = "bg-red-500";
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          Registered
        </span>
        <span className="font-medium text-slate-700">
          {registeredCount} / {maxRegistrations}
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-100">
        <div className={`h-2 rounded-full ${barClass}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

// One event on the dashboard: banner, status, date, place, seats and two buttons.
function EventRow({ event }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative h-32 bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500">
        {event.bannerUrl ? (
          <img src={event.bannerUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-white/60">
            <CalendarDays className="h-10 w-10" aria-hidden="true" />
          </div>
        )}
        <div className="absolute left-3 top-3">
          <EventStatusBadge status={event.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0 space-y-1.5">
          <h3 className="truncate text-base font-semibold text-slate-900">{event.name}</h3>
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            {formatDateTime(event.startAt)}
          </p>
          <PlaceLine event={event} />
        </div>

        <SeatsBar registeredCount={event.registeredCount} maxRegistrations={event.maxRegistrations} />

        <div className="mt-auto flex gap-2 pt-1">
          <Button as={Link} to={`/events/${event.id}/manage`} variant="secondary" size="small" className="flex-1">
            Manage
          </Button>
          <Button as={Link} to={`/events/${event.id}/setup`} variant="ghost" size="small">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
        </div>
      </div>
    </article>
  );
}

export default EventRow;
