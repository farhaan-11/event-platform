// Search box + ticket dropdown + date range above the participant table (PDF M9).
// The parent keeps the values; this component only shows them and reports changes.

import { Search } from "lucide-react";
import Input from "../ui/Input.jsx";
import Select from "../ui/Select.jsx";
import Button from "../ui/Button.jsx";

function ParticipantFilters({ searchText, filters, ticketCategories, onSearchTextChange, onFilterChange, onClear }) {
  const hasAnyFilter = searchText || filters.ticketCategoryId || filters.from || filters.to;

  return (
    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end">
      <Input
        id="participant-search"
        label="Search"
        type="search"
        icon={Search}
        placeholder="Name, email or phone"
        maxLength={100}
        value={searchText}
        onChange={(event) => onSearchTextChange(event.target.value)}
      />

      <Select
        id="participant-ticket"
        label="Ticket"
        value={filters.ticketCategoryId}
        onChange={(event) => onFilterChange("ticketCategoryId", event.target.value)}
      >
        <option value="">All tickets</option>
        {ticketCategories.map((ticket) => (
          <option key={ticket._id} value={ticket._id}>
            {ticket.name}
          </option>
        ))}
      </Select>

      {/* The "to" box cannot pick a day before "from", so the range is always in order (V10). */}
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

      {/* The button keeps its place even when hidden, so the row does not jump. */}
      <Button variant="secondary" className={hasAnyFilter ? "" : "invisible"} onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}

export default ParticipantFilters;
