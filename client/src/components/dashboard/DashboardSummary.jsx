// The two blocks of the dashboard that show numbers (PDF Module 2):
// the three count cards, and the latest registrations.

import { Link } from "react-router";
import { CalendarDays, Radio, Ticket, Users } from "lucide-react";
import { formatDateTime } from "../../utils/dateTime.js";
import Card from "../ui/Card.jsx";

// Each count card has its own colour for the small icon tile.
const toneClasses = {
  indigo: "bg-indigo-100 text-indigo-600",
  emerald: "bg-emerald-100 text-emerald-600",
  violet: "bg-violet-100 text-violet-600",
};

function CountCard({ label, value, note, icon: Icon, tone }) {
  return (
    <Card className="flex items-start justify-between gap-4 sm:p-5">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
        <p className="mt-1 text-xs text-slate-500">{note}</p>
      </div>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${toneClasses[tone]}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
    </Card>
  );
}

// Three numbers in a row on wide screens, one under the other on a phone.
export function StatCards({ counts }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <CountCard
        label="Total events"
        value={counts.totalEvents}
        note="Drafts and cancelled included"
        icon={CalendarDays}
        tone="indigo"
      />
      <CountCard
        label="Active events"
        value={counts.activeEvents}
        note="Published and not ended yet"
        icon={Radio}
        tone="emerald"
      />
      <CountCard
        label="Total registrations"
        value={counts.totalRegistrations}
        note="Across all your events"
        icon={Users}
        tone="violet"
      />
    </div>
  );
}

// One registration: who, which event and ticket, and when.
// Clicking it opens that event's Manage page, where the full details are.
function RecentRegistrationRow({ registration }) {
  return (
    <li>
      <Link
        to={`/events/${registration.eventId}/manage`}
        className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
          {registration.name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-900">{registration.name}</p>
          <p className="truncate text-xs text-slate-500">
            {registration.eventName} · {registration.ticketCategoryName}
          </p>
        </div>
        <p className="hidden shrink-0 text-xs text-slate-400 xl:block">{formatDateTime(registration.createdAt)}</p>
      </Link>
    </li>
  );
}

export function RecentRegistrations({ registrations }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
        <Ticket className="h-4 w-4 text-slate-400" aria-hidden="true" />
        <h2 className="text-base font-semibold text-slate-900">Recent registrations</h2>
      </div>

      {registrations.length === 0 && (
        <p className="px-5 py-8 text-center text-sm text-slate-500">
          No registrations yet. They show up here as people register.
        </p>
      )}

      {registrations.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {registrations.map((registration) => (
            <RecentRegistrationRow key={registration.registrationCode} registration={registration} />
          ))}
        </ul>
      )}
    </section>
  );
}
