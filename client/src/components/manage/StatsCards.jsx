// The numbers on top of the Manage page (PDF M9 per-event stats).
// StatCards = the four number cards. TicketBreakdown = one bar per ticket.

import { Armchair, Gauge, Ticket, Users } from "lucide-react";
import Card from "../ui/Card.jsx";

const toneClasses = {
  indigo: "bg-indigo-100 text-indigo-600",
  emerald: "bg-emerald-100 text-emerald-600",
  violet: "bg-violet-100 text-violet-600",
  amber: "bg-amber-100 text-amber-600",
};

function StatCard({ label, value, note, icon: Icon, tone }) {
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

// How full the event is, as a whole number: 48 of 50 seats → 96.
// We handle 0, missing and undefined up front, so a draft event with no limit
// shows "0 %" instead of "NaN %".
function getFilledPercent(stats) {
  if (!stats.maxRegistrations || stats.maxRegistrations <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((stats.totalRegistrations / stats.maxRegistrations) * 100));
}

export function StatCards({ stats }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Total registrations"
        value={stats.totalRegistrations}
        note="People registered so far"
        icon={Users}
        tone="indigo"
      />
      <StatCard
        label="Seats remaining"
        value={stats.seatsRemaining}
        note="Still open for booking"
        icon={Armchair}
        tone="emerald"
      />
      <StatCard
        label="Event limit"
        value={stats.maxRegistrations}
        note="Most people who can register"
        icon={Ticket}
        tone="violet"
      />
      <StatCard
        label="Filled"
        value={`${getFilledPercent(stats)}%`}
        note="Registrations out of the limit"
        icon={Gauge}
        tone="amber"
      />
    </div>
  );
}

// One ticket: "VIP · 48 / 50 sold · 2 left", with a bar that fills as seats sell.
function TicketStat({ ticket }) {
  let filledPercent = 0;
  if (ticket.quantity > 0) {
    filledPercent = Math.round((ticket.soldCount / ticket.quantity) * 100);
  }

  return (
    <li>
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate text-sm font-medium text-slate-800">{ticket.name}</p>
        <p className="shrink-0 text-sm text-slate-600">
          {ticket.soldCount} / {ticket.quantity} sold
        </p>
      </div>
      <div className="mt-2 h-2 rounded-full bg-slate-100">
        <div
          className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
          style={{ width: `${filledPercent}%` }}
        />
      </div>
      <p className="mt-1 text-xs text-slate-500">{ticket.remaining} left</p>
    </li>
  );
}

export function TicketBreakdown({ stats }) {
  return (
    <Card as="section" className="h-full">
      <h2 className="mb-4 text-base font-semibold text-slate-900">Sales by ticket</h2>
      {stats.byCategory.length === 0 && <p className="text-sm text-slate-500">No ticket categories yet.</p>}
      <ul className="space-y-5">
        {stats.byCategory.map((ticket) => (
          <TicketStat key={ticket.id} ticket={ticket} />
        ))}
      </ul>
    </Card>
  );
}
