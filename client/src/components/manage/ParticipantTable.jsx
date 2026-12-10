// The participant list: one row per registration, newest first. Clicking a row opens the details.

import { formatDateTime } from "../../utils/dateTime.js";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";

// A round avatar with the first letter of the name.
function Avatar({ name }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-semibold text-white">
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function ParticipantRow({ registration, onOpen }) {
  return (
    <tr
      className="cursor-pointer border-t border-slate-100 transition-colors hover:bg-indigo-50/60"
      onClick={() => onOpen(registration.id)}
    >
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar name={registration.name} />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{registration.name}</p>
            <p className="truncate text-xs text-slate-500">{registration.email}</p>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{registration.phone || "-"}</td>
      <td className="px-4 py-3">
        <Badge tone="brand">{registration.ticketCategoryName}</Badge>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDateTime(registration.createdAt)}</td>
      <td className="px-4 py-3 text-right">
        {/* A real button too, so keyboard users can open the details. */}
        <button
          type="button"
          className="text-sm font-medium text-indigo-600 hover:underline"
          onClick={(event) => {
            // We stop here so the row click does not open the details a second time.
            event.stopPropagation();
            onOpen(registration.id);
          }}
        >
          View
        </button>
      </td>
    </tr>
  );
}

// "Showing 21-40 of 230" + Previous / Next.
function Pagination({ page, limit, total, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const firstShown = (page - 1) * limit + 1;
  const lastShown = Math.min(page * limit, total);

  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-600">
      <p>
        Showing {firstShown}-{lastShown} of {total}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" size="small" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Previous
        </Button>
        <Button variant="secondary" size="small" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}

function ParticipantTable({ result, onOpen, onPageChange }) {
  return (
    <div>
      {/* On a small screen the table scrolls sideways instead of breaking the page. */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Participant</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Ticket</th>
              <th className="px-4 py-3">Registered</th>
              <th className="px-4 py-3">
                <span className="sr-only">Details</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((registration) => (
              <ParticipantRow key={registration.id} registration={registration} onOpen={onOpen} />
            ))}
          </tbody>
        </table>
      </div>

      <Pagination page={result.page} limit={result.limit} total={result.total} onPageChange={onPageChange} />
    </div>
  );
}

export default ParticipantTable;
