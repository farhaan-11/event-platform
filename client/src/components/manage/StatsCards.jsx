// The numbers on top of the Manage page (PDF M9 per-event stats).

function StatCard({ label, value, note }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-800">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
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
    <li className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate font-medium text-gray-800">{ticket.name}</p>
        <p className="shrink-0 text-sm text-gray-600">
          {ticket.soldCount} / {ticket.quantity} sold
        </p>
      </div>
      <div className="mt-2 h-2 rounded-full bg-gray-100">
        <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${filledPercent}%` }} />
      </div>
      <p className="mt-1 text-xs text-gray-500">{ticket.remaining} left</p>
    </li>
  );
}

function StatsCards({ stats }) {
  return (
    <section className="mb-8">
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Total registrations" value={stats.totalRegistrations} />
        <StatCard label="Seats remaining" value={stats.seatsRemaining} />
        <StatCard label="Event limit" value={stats.maxRegistrations} note="Most people who can register" />
      </div>

      <h2 className="mb-2 text-sm font-semibold text-gray-700">By ticket</h2>
      {stats.byCategory.length === 0 && <p className="text-sm text-gray-500">No ticket categories yet.</p>}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {stats.byCategory.map((ticket) => (
          <TicketStat key={ticket.id} ticket={ticket} />
        ))}
      </ul>
    </section>
  );
}

export default StatsCards;
