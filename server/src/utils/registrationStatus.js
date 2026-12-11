
import { CLOSED_REASONS, EVENT_STATUS } from "@app/shared";

const NOT_PUBLISHED = "not_published";

function closedBecause(reason) {
  return { open: false, reason: reason };
}

export function getEventRemaining(event) {
  const remaining = event.maxRegistrations - event.registeredCount;
  return Math.max(0, remaining);
}

export function getTicketRemaining(event, ticket) {
  const ticketLeft = Math.max(0, ticket.quantity - ticket.soldCount);
  const eventLeft = getEventRemaining(event);
  return Math.min(ticketLeft, eventLeft);
}

function hasAnyTicketLeft(event) {
  for (const ticket of event.ticketCategories) {
    if (getTicketRemaining(event, ticket) > 0) {
      return true;
    }
  }
  return false;
}

export function getRegistrationStatus(event, now) {
  if (event.status === EVENT_STATUS.CANCELLED) {
    return closedBecause(CLOSED_REASONS.CANCELLED);
  }
  if (event.status !== EVENT_STATUS.PUBLISHED) {
    return closedBecause(NOT_PUBLISHED);
  }

  if (event.registrationsClosed) {
    return closedBecause(CLOSED_REASONS.CLOSED);
  }

  if (!event.registrationStartAt || now < event.registrationStartAt) {
    return closedBecause(CLOSED_REASONS.NOT_STARTED);
  }
  if (!event.registrationEndAt || now > event.registrationEndAt) {
    return closedBecause(CLOSED_REASONS.ENDED);
  }

  if (getEventRemaining(event) === 0 || !hasAnyTicketLeft(event)) {
    return closedBecause(CLOSED_REASONS.SOLD_OUT);
  }

  return { open: true, reason: null };
}
