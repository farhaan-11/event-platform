// The top of the dashboard (PDF Module 2): three numbers and the latest registrations.

import { Link } from "react-router";
import { formatDateTime } from "../../utils/dateTime.js";

function CountCard({ label, value, note }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-800">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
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
        className="flex flex-col gap-1 px-4 py-3 hover:bg-gray-50 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0">
          <p className="truncate font-medium text-gray-800">{registration.name}</p>
          <p className="truncate text-sm text-gray-500">{registration.email}</p>
        </div>
        <div className="min-w-0 text-sm sm:text-right">
          <p className="truncate text-gray-700">
            {registration.eventName} · {registration.ticketCategoryName}
          </p>
          <p className="text-xs text-gray-500">{formatDateTime(registration.createdAt)}</p>
        </div>
      </Link>
    </li>
  );
}

function DashboardSummary({ dashboard }) {
  const { counts, recentRegistrations } = dashboard;

  return (
    <section className="mb-8">
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <CountCard label="Total events" value={counts.totalEvents} note="Drafts and cancelled included" />
        <CountCard label="Active events" value={counts.activeEvents} note="Published and not ended yet" />
        <CountCard label="Total registrations" value={counts.totalRegistrations} note="Across all your events" />
      </div>

      <h2 className="mb-3 text-lg font-semibold text-gray-800">Recent registrations</h2>
      {recentRegistrations.length === 0 && (
        <p className="text-sm text-gray-500">No registrations yet. They show up here as people register.</p>
      )}
      {recentRegistrations.length > 0 && (
        <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
          {recentRegistrations.map((registration) => (
            <RecentRegistrationRow key={registration.registrationCode} registration={registration} />
          ))}
        </ul>
      )}
    </section>
  );
}

export default DashboardSummary;
