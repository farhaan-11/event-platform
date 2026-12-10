// Search box + ticket dropdown + date range above the participant table (PDF M9).
// The parent keeps the values; this component only shows them and reports changes.

import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";

function ParticipantFilters({ searchText, filters, ticketCategories, onSearchTextChange, onFilterChange, onClear }) {
  const hasAnyFilter = searchText || filters.ticketCategoryId || filters.from || filters.to;

  return (
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
      <Input
        id="participant-search"
        label="Search"
        type="search"
        placeholder="Name, email or phone"
        maxLength={100}
        value={searchText}
        onChange={(event) => onSearchTextChange(event.target.value)}
        className="lg:col-span-2"
      />

      <div>
        <label htmlFor="participant-ticket" className="mb-1 block text-sm font-medium text-gray-700">
          Ticket
        </label>
        <select
          id="participant-ticket"
          value={filters.ticketCategoryId}
          onChange={(event) => onFilterChange("ticketCategoryId", event.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
        >
          <option value="">All tickets</option>
          {ticketCategories.map((ticket) => (
            <option key={ticket._id} value={ticket._id}>
              {ticket.name}
            </option>
          ))}
        </select>
      </div>

      {/* The "to" box cannot pick a day before "from", so the range is always in order. */}
      <Input
        id="participant-from"
        label="Registered from"
        type="date"
        value={filters.from}
        max={filters.to || undefined}
        onChange={(event) => onFilterChange("from", event.target.value)}
      />
      <Input
        id="participant-to"
        label="Registered to"
        type="date"
        value={filters.to}
        min={filters.from || undefined}
        onChange={(event) => onFilterChange("to", event.target.value)}
      />

      {hasAnyFilter && (
        <div className="lg:col-span-5">
          <Button variant="secondary" onClick={onClear}>
            Clear filters
          </Button>
        </div>
      )}
    </div>
  );
}

export default ParticipantFilters;
