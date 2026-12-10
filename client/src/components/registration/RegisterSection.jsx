// The "Register" part at the bottom of the event page (D14): tickets + form, or why it is closed.
// The public page and the organizer's preview both use it, so the preview matches the live page (D20).

import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { CLOSED_REASONS } from "@app/shared";
import { registerForEvent } from "../../api/public.js";
import DynamicForm from "./DynamicForm.jsx";
import TicketPicker, { seatsLeftText } from "./TicketPicker.jsx";
import { formatDate, formatTime } from "../../utils/dateTime.js";

// "Sun, 10 Jan 2027, 10:00 am"
function formatDateAndTime(isoDate) {
  return `${formatDate(isoDate)}, ${formatTime(isoDate)}`;
}

// The message a visitor sees when registration is not open (DESIGN §3 reasons).
function getClosedMessage(reason, event) {
  if (reason === CLOSED_REASONS.CANCELLED) {
    return "This event has been cancelled.";
  }
  if (reason === CLOSED_REASONS.CLOSED) {
    return "Registrations for this event are closed.";
  }
  if (reason === CLOSED_REASONS.NOT_STARTED) {
    return `Registration opens on ${formatDateAndTime(event.registrationStartAt)}.`;
  }
  if (reason === CLOSED_REASONS.ENDED) {
    return `Registration closed on ${formatDateAndTime(event.registrationEndAt)}.`;
  }
  if (reason === CLOSED_REASONS.SOLD_OUT) {
    return "All seats are booked. This event is sold out.";
  }
  return "Registration is not open right now.";
}

// If only one ticket can be picked, we pick it for the visitor.
function getStartingTicketId(tickets) {
  const availableTickets = tickets.filter((ticket) => ticket.remaining > 0);
  if (availableTickets.length === 1) {
    return availableTickets[0]._id;
  }
  return "";
}

const closedBoxClasses = "rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800";

// Tickets + form, or the reason registration is closed.
// isPreview: the organizer's preview. The form can be tried out, but nothing is saved.
// onSeatsChanged reloads the seat numbers, e.g. after a "sold out" answer.
function RegistrationBox({ event, registration, isPreview, onSeatsChanged }) {
  const navigate = useNavigate();
  const [selectedTicketId, setSelectedTicketId] = useState(getStartingTicketId(event.tickets));
  const [ticketError, setTicketError] = useState("");
  // Only in the preview: shown when every answer passed the checks.
  const [previewMessage, setPreviewMessage] = useState("");

  // After the seat numbers reload, a ticket that just sold out must not stay selected.
  useEffect(() => {
    const selectedTicket = event.tickets.find((ticket) => ticket._id === selectedTicketId);
    if (selectedTicket && selectedTicket.remaining <= 0) {
      setSelectedTicketId("");
    }
  }, [event.tickets, selectedTicketId]);

  function handleTicketSelect(ticketId) {
    setSelectedTicketId(ticketId);
    setTicketError("");
  }

  // DynamicForm has already checked the answers. We check the ticket here, then send.
  async function handleRegister(answers) {
    setPreviewMessage("");
    if (!selectedTicketId) {
      setTicketError("Please choose a ticket");
      return;
    }

    // In the preview we stop here: the answers passed every check, and nothing is sent.
    if (isPreview) {
      setPreviewMessage("All answers are valid. This is a preview, so nothing was saved.");
      return;
    }

    try {
      const registrationCode = await registerForEvent(event.slug, selectedTicketId, answers);
      navigate(`/event/${event.slug}/confirmed/${registrationCode}`);
    } catch (error) {
      // 409 means the event state changed (sold out, closed or already
      // registered), so the seat counts and status need a fresh read. A 400 is
      // a per-field answer error — DynamicForm handles it on its own, and
      // reloading here would clobber those field errors.
      const status = error.response?.status;
      if (status === 409) {
        onSeatsChanged();
      }
      // The server can also send a ticket error (e.g. the ticket was deleted
      // between the page load and the click). DynamicForm only knows how to
      // show messages under its form fields, so we take the ticket message
      // out here and show it above the ticket picker.
      const serverFields = error.response?.data?.error?.fields;
      if (serverFields && serverFields.ticketCategoryId) {
        setTicketError(serverFields.ticketCategoryId);
        delete serverFields.ticketCategoryId;
      }
      // DynamicForm shows the server's message under the button.
      throw error;
    }
  }

  // A draft is "not open" by design, but the organizer still wants to see the form in the preview.
  // This check comes first, so a visitor never sees the Step 4 note below.
  if (!registration.open && !isPreview) {
    return <p className={closedBoxClasses}>{getClosedMessage(registration.reason, event)}</p>;
  }

  // Without tickets there is nothing to pick. Only the organizer's preview can get here.
  if (event.tickets.length === 0) {
    return <p className={closedBoxClasses}>Add a ticket category in Step 4 to see the form here.</p>;
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-gray-600">
        {seatsLeftText(event.eventRemaining)} · Registration closes on{" "}
        {formatDateAndTime(event.registrationEndAt)}
      </p>
      <TicketPicker
        tickets={event.tickets}
        selectedTicketId={selectedTicketId}
        onSelect={handleTicketSelect}
        error={ticketError}
      />
      <DynamicForm formFields={event.formFields} submitLabel="Register" onSubmit={handleRegister} />
      {previewMessage && <p className="text-sm text-green-600">{previewMessage}</p>}
    </div>
  );
}

// The register card. On a wide screen it sticks on the right while the visitor reads the page.
// "themed-register" makes the button and the radio buttons use the organizer's main color (see index.css).
function RegisterSection({ event, registration, isPreview = false, onSeatsChanged }) {
  return (
    <section
      id="register"
      className="themed-register scroll-mt-6 overflow-hidden rounded-2xl bg-white text-gray-800 shadow-xl ring-1 ring-black/10 lg:sticky lg:top-6"
    >
      {/* A band in the theme color, so the card looks like part of the page. */}
      <div className="bg-(--page-primary) px-5 py-4 text-white sm:px-6">
        <h2 className="text-lg font-bold">Reserve your seat</h2>
        <p className="text-sm text-white/85">Free registration · Takes a minute</p>
      </div>
      <div className="p-5 sm:p-6">
        <RegistrationBox
          event={event}
          registration={registration}
          isPreview={isPreview}
          onSeatsChanged={onSeatsChanged}
        />
      </div>
    </section>
  );
}

export default RegisterSection;
