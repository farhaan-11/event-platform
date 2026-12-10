import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { CLOSED_REASONS } from "@app/shared";
import { getErrorMessage } from "../api/client.js";
import { getPublicEvent, registerForEvent } from "../api/public.js";
import LandingPage from "../components/landing/LandingPage.jsx";
import DynamicForm from "../components/registration/DynamicForm.jsx";
import TicketPicker, { seatsLeftText } from "../components/registration/TicketPicker.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { formatDate, formatTime } from "../utils/dateTime.js";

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

// The registration box under the landing page: tickets + form, or the reason it is closed.
// onSeatsChanged reloads the seat numbers, e.g. after a "sold out" answer.
function RegistrationBox({ event, registration, onSeatsChanged }) {
  const navigate = useNavigate();
  const [selectedTicketId, setSelectedTicketId] = useState(getStartingTicketId(event.tickets));
  const [ticketError, setTicketError] = useState("");

  function handleTicketSelect(ticketId) {
    setSelectedTicketId(ticketId);
    setTicketError("");
  }

  // DynamicForm has already checked the answers. We check the ticket here, then send.
  async function handleRegister(answers) {
    if (!selectedTicketId) {
      setTicketError("Please choose a ticket");
      return;
    }

    try {
      const registrationCode = await registerForEvent(event.slug, selectedTicketId, answers);
      navigate(`/event/${event.slug}/confirmed/${registrationCode}`);
    } catch (error) {
      // 409 = sold out, closed or already registered. The seat numbers on screen may be old,
      // so we load them again. The form keeps the visitor's answers.
      if (error.response && error.response.status === 409) {
        onSeatsChanged();
      }
      // DynamicForm shows the server's message under the button.
      throw error;
    }
  }

  if (!registration.open) {
    return (
      <p className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        {getClosedMessage(registration.reason, event)}
      </p>
    );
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
    </div>
  );
}

// /event/:slug: the page anyone can open without logging in (PDF M7).
function PublicEventPage() {
  const { slug } = useParams();

  const [pageData, setPageData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isNotFound, setIsNotFound] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // If the visitor leaves before the answer comes, we must not update this page.
    let isPageClosed = false;

    async function loadEvent() {
      try {
        const data = await getPublicEvent(slug);
        if (!isPageClosed) {
          setPageData(data);
          document.title = data.event.name;
        }
      } catch (error) {
        if (isPageClosed) {
          return;
        }
        // 404 = no such event, or it is still a draft.
        if (error.response && error.response.status === 404) {
          setIsNotFound(true);
        } else {
          setLoadError(getErrorMessage(error));
        }
      } finally {
        if (!isPageClosed) {
          setIsLoading(false);
        }
      }
    }

    loadEvent();

    return () => {
      isPageClosed = true;
    };
  }, [slug, reloadCount]);

  function handleRetry() {
    setLoadError("");
    setIsLoading(true);
    setReloadCount((count) => count + 1);
  }

  // A quiet reload of seats and status: no spinner, so the form and its answers stay on screen.
  async function refreshSeats() {
    try {
      const data = await getPublicEvent(slug);
      setPageData(data);
    } catch {
      // We keep the old numbers. The visitor already sees the server's error message.
    }
  }

  if (isLoading) {
    return (
      <main className="flex justify-center p-12 text-indigo-600">
        <Spinner />
      </main>
    );
  }

  if (isNotFound) {
    return (
      <main className="mx-auto max-w-md p-8">
        <EmptyState title="Event not found" message="This event does not exist or is not public." />
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-md p-8">
        <ErrorMessage message={loadError} onRetry={handleRetry} />
      </main>
    );
  }

  const { event, registration } = pageData;
  const isCancelled = event.status === "cancelled";

  return (
    <main>
      {isCancelled && (
        <p className="bg-red-600 p-3 text-center text-sm font-medium text-white">
          This event has been cancelled.
        </p>
      )}

      {/* The form is always at the bottom of the page (D14), inside the page theme. */}
      <LandingPage event={event}>
        <section id="register" className="border-t border-gray-200 py-10 dark:border-gray-700">
          <div className="mx-auto max-w-xl px-4">
            <h2 className="mb-4 text-2xl font-bold text-(--page-primary)">Register</h2>
            {/* The form inputs are made for a light page. A white card keeps them easy to
                read on a dark theme too. */}
            <div className="rounded-lg bg-white p-4 text-gray-800 sm:p-6">
              <RegistrationBox event={event} registration={registration} onSeatsChanged={refreshSeats} />
            </div>
          </div>
        </section>
      </LandingPage>
    </main>
  );
}

export default PublicEventPage;
