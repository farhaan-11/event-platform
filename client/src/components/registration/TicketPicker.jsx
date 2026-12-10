// The ticket choice above the registration form. A sold-out ticket is shown but cannot be picked.

// "Sold out", "1 seat left", "12 seats left". The page header uses it too.
export function seatsLeftText(remaining) {
  if (remaining === 0) {
    return "Sold out";
  }
  if (remaining === 1) {
    return "1 seat left";
  }
  return `${remaining} seats left`;
}

function TicketPicker({ tickets, selectedTicketId, onSelect, error }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium text-gray-700">
        Choose a ticket <span className="text-red-600">*</span>
      </legend>

      {tickets.map((ticket) => {
        const isSoldOut = ticket.remaining === 0;
        const isSelected = ticket._id === selectedTicketId;

        let classes = "flex items-center justify-between gap-3 rounded-lg border p-3 text-sm transition";
        if (isSoldOut) {
          classes = `${classes} cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400`;
        } else if (isSelected) {
          classes = `${classes} cursor-pointer border-(--page-primary) bg-(--page-primary)/10 ring-1 ring-(--page-primary)`;
        } else {
          classes = `${classes} cursor-pointer border-gray-300 hover:border-gray-400`;
        }

        return (
          <label key={ticket._id} className={classes}>
            <span className="flex items-center gap-2">
              <input
                type="radio"
                name="ticket"
                value={ticket._id}
                checked={isSelected}
                disabled={isSoldOut}
                onChange={() => onSelect(ticket._id)}
              />
              <span className="font-medium">{ticket.name}</span>
            </span>
            <span>{seatsLeftText(ticket.remaining)}</span>
          </label>
        );
      })}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </fieldset>
  );
}

export default TicketPicker;
