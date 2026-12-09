import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";

// One ticket category: name, seats, how many registered, and a Remove button.
// A category with registrations cannot be removed (D7). The server checks this too.
function TicketRow({ category, categoryIndex, errors, canRemove, onChange, onRemove }) {
  const idStart = `ticket-${categoryIndex}`;
  const errorStart = `ticketCategories.${categoryIndex}`;
  const hasRegistrations = category.soldCount > 0;

  return (
    <div className="rounded-md border border-gray-200 p-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <Input
          label="Ticket name"
          id={`${idStart}-name`}
          placeholder="e.g. Student Pass"
          value={category.name}
          onChange={(event) => onChange({ ...category, name: event.target.value })}
          error={errors[`${errorStart}.name`]}
        />
        <Input
          label="Seats"
          id={`${idStart}-quantity`}
          type="number"
          min="1"
          step="1"
          placeholder="e.g. 100"
          value={category.quantity}
          onChange={(event) => onChange({ ...category, quantity: event.target.value })}
          error={errors[`${errorStart}.quantity`]}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-sm text-gray-500">
          {hasRegistrations && `${category.soldCount} registered`}
        </p>
        <Button
          variant="secondary"
          disabled={!canRemove || hasRegistrations}
          title={hasRegistrations ? "People registered for this ticket, so it cannot be removed" : undefined}
          onClick={onRemove}
        >
          Remove
        </Button>
      </div>
    </div>
  );
}

export default TicketRow;
