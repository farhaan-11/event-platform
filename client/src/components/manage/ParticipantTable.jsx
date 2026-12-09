// The participant list: one row per registration, newest first. Clicking a row opens the details.

import { formatDateTime } from "../../utils/dateTime.js";
import Button from "../ui/Button.jsx";

function ParticipantRow({ registration, onOpen }) {
  return (
    <tr
      className="cursor-pointer border-t border-gray-100 hover:bg-indigo-50"
      onClick={() => onOpen(registration.id)}
    >
      <td className="px-3 py-2 font-medium text-gray-800">{registration.name}</td>
      <td className="px-3 py-2 text-gray-600">{registration.email}</td>
      <td className="px-3 py-2 text-gray-600">{registration.phone || "-"}</td>
      <td className="px-3 py-2 text-gray-600">{registration.ticketCategoryName}</td>
      <td className="whitespace-nowrap px-3 py-2 text-gray-600">{formatDateTime(registration.createdAt)}</td>
      <td className="px-3 py-2">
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
    <div className="mt-3 flex items-center justify-between gap-3 text-sm text-gray-600">
      <p>
        Showing {firstShown}-{lastShown} of {total}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Previous
        </Button>
        <Button variant="secondary" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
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
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Phone</th>
              <th className="px-3 py-2">Ticket</th>
              <th className="px-3 py-2">Registered</th>
              <th className="px-3 py-2">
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
