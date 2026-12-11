
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { CLOSED_REASONS } from "@app/shared";
import { registerForEvent } from "../../api/public.js";
import DynamicForm from "./DynamicForm.jsx";
import TicketPicker, { seatsLeftText } from "./TicketPicker.jsx";
import { formatDate, formatTime } from "../../utils/dateTime.js";

function formatDateAndTime(isoDate) {
  return `${formatDate(isoDate)}, ${formatTime(isoDate)}`;
}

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

function getStartingTicketId(tickets) {
  const availableTickets = tickets.filter((ticket) => ticket.remaining > 0);
  if (availableTickets.length === 1) {
    return availableTickets[0]._id;
  }
  return "";
}

const closedBoxClasses = "rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800";

function RegistrationBox({ event, registration, isPreview, onSeatsChanged }) {
  const navigate = useNavigate();
  const [selectedTicketId, setSelectedTicketId] = useState(getStartingTicketId(event.tickets));
  const [ticketError, setTicketError] = useState("");
  const [previewMessage, setPreviewMessage] = useState("");

  // a ticket that just sold out must not stay selected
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

  async function handleRegister(answers) {
    setPreviewMessage("");
    if (!selectedTicketId) {
      setTicketError("Please choose a ticket");
      return;
    }

    if (isPreview) {
      setPreviewMessage("All answers are valid. This is a preview, so nothing was saved.");
      return;
    }

    try {
      const registrationCode = await registerForEvent(event.slug, selectedTicketId, answers);
      navigate(`/event/${event.slug}/confirmed/${registrationCode}`);
    } catch (error) {
      // 409 means the state changed, reload seat counts
      const status = error.response?.status;
      if (status === 409) {
        onSeatsChanged();
      }
      const serverFields = error.response?.data?.error?.fields;
      if (serverFields && serverFields.ticketCategoryId) {
        setTicketError(serverFields.ticketCategoryId);
        delete serverFields.ticketCategoryId;
      }
      throw error;
    }
  }

  if (!registration.open && !isPreview) {
    return <p className={closedBoxClasses}>{getClosedMessage(registration.reason, event)}</p>;
  }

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

function RegisterSection({ event, registration, isPreview = false, onSeatsChanged }) {
  return (
    <section
      id="register"
      className="themed-register scroll-mt-6 overflow-hidden rounded-2xl bg-white text-gray-800 shadow-xl ring-1 ring-black/10 lg:sticky lg:top-6"
    >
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
