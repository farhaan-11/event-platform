// Is registration open right now, and how many seats are left? (DESIGN §3, SPEC §2)
// We work this out on every request from the event itself (D8), so it is never out of date.
// No database calls here: only reading the event.

import { CLOSED_REASONS, EVENT_STATUS } from "@app/shared";

// Only for a draft. The public page gives 404 for drafts anyway (C7); this is a safety net.
const NOT_PUBLISHED = "not_published";

function closedBecause(reason) {
  return { open: false, reason: reason };
}

// Seats left in the whole event. Never below 0.
export function getEventRemaining(event) {
  const remaining = event.maxRegistrations - event.registeredCount;
  return Math.max(0, remaining);
}

// Seats left in one ticket: its own seats, but never more than the event has left.
// Example: VIP has 10 left, but the event has only 3 left → VIP shows 3.
export function getTicketRemaining(event, ticket) {
  const ticketLeft = Math.max(0, ticket.quantity - ticket.soldCount);
  const eventLeft = getEventRemaining(event);
  return Math.min(ticketLeft, eventLeft);
}

// true if at least one ticket still has a seat.
function hasAnyTicketLeft(event) {
  for (const ticket of event.ticketCategories) {
    if (getTicketRemaining(event, ticket) > 0) {
      return true;
    }
  }
  return false;
}

// Returns { open, reason }. The checks run in the DESIGN §3 order,
// and the first one that fails gives the reason.
// now is a parameter, so tests can pass any time they want.
export function getRegistrationStatus(event, now) {
  if (event.status === EVENT_STATUS.CANCELLED) {
    return closedBecause(CLOSED_REASONS.CANCELLED);
  }
  if (event.status !== EVENT_STATUS.PUBLISHED) {
    return closedBecause(NOT_PUBLISHED);
  }

  // The organizer closed registrations by hand.
  if (event.registrationsClosed) {
    return closedBecause(CLOSED_REASONS.CLOSED);
  }

  // Publish makes sure both dates are set (D18). A missing date still counts as "not open".
  if (!event.registrationStartAt || now < event.registrationStartAt) {
    return closedBecause(CLOSED_REASONS.NOT_STARTED);
  }
  if (!event.registrationEndAt || now > event.registrationEndAt) {
    return closedBecause(CLOSED_REASONS.ENDED);
  }

  // Sold out: the event limit is reached, or every ticket is full.
  // Example: limit 200, tickets 100 + 50, all 150 sold → nothing left to pick.
  if (getEventRemaining(event) === 0 || !hasAnyTicketLeft(event)) {
    return closedBecause(CLOSED_REASONS.SOLD_OUT);
  }

  return { open: true, reason: null };
}
