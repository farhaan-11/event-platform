import { Ticket, Trash2 } from "lucide-react";
import Input from "../ui/Input.jsx";
import { blockNonDigitKeys } from "../../utils/numberInput.js";

// One ticket category: name, seats, how many registered, and a Remove button.
// A category with registrations cannot be removed (D7). The server checks this too.
function TicketRow({ category, categoryIndex, errors, canRemove, onChange, onRemove }) {
  const idStart = `ticket-${categoryIndex}`;
  const errorStart = `ticketCategories.${categoryIndex}`;
  const hasRegistrations = category.soldCount > 0;
  const isRemoveDisabled = !canRemove || hasRegistrations;

  return (
    <div className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
        <Ticket className="h-4 w-4" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="grid gap-3 @md:grid-cols-[1fr_10rem]">
          <Input
            label="Ticket name"
            id={`${idStart}-name`}
            placeholder="e.g. Student Pass"
            maxLength={50}
            value={category.name}
            onChange={(event) => onChange({ ...category, name: event.target.value })}
            error={errors[`${errorStart}.name`]}
          />
          <Input
            label="Seats"
            id={`${idStart}-quantity`}
            type="number"
            min="1"
            max="100000"
            step="1"
            placeholder="e.g. 100"
            value={category.quantity}
            onKeyDown={blockNonDigitKeys}
            onChange={(event) => onChange({ ...category, quantity: event.target.value })}
            error={errors[`${errorStart}.quantity`]}
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-sm text-slate-500">{hasRegistrations && `${category.soldCount} registered`}</p>
          <button
            type="button"
            disabled={isRemoveDisabled}
            title={hasRegistrations ? "People registered for this ticket, so it cannot be removed" : undefined}
            onClick={onRemove}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-500"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}

export default TicketRow;
