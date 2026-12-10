import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api/client.js";
import { getEvents } from "../api/events.js";
import { getDashboard } from "../api/dashboard.js";
import Button from "../components/ui/Button.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import EventRow from "../components/EventRow.jsx";
import DashboardSummary from "../components/dashboard/DashboardSummary.jsx";

// A link that looks like our primary Button. We use a Link, not a <button>,
// because clicking it opens another page.
const createLinkClasses =
  "inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700";

// An event is "upcoming" until it ends, so an event that is running right now is still upcoming.
// Upcoming: the soonest first. Past: the one that ended last comes first.
function splitEvents(events) {
  const now = new Date();
  const upcomingEvents = [];
  const pastEvents = [];

  for (const event of events) {
    // A cancelled event is never upcoming, even if its date is in the future.
    const isCancelled = event.status === "cancelled";
    if (!isCancelled && new Date(event.endAt) >= now) {
      upcomingEvents.push(event);
    } else {
      pastEvents.push(event);
    }
  }

  upcomingEvents.sort((first, second) => new Date(first.startAt) - new Date(second.startAt));
  pastEvents.sort((first, second) => new Date(second.startAt) - new Date(first.startAt));

  return { upcomingEvents, pastEvents };
}

// One part of the list ("Upcoming" or "Past") with its own empty text.
function EventSection({ title, events, emptyText }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-lg font-semibold text-gray-800">
        {title} <span className="text-sm font-normal text-gray-500">({events.length})</span>
      </h2>

      {events.length === 0 && <p className="text-sm text-gray-500">{emptyText}</p>}

      <div className="flex flex-col gap-3">
        {events.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
      </div>
    </section>
  );
}

function DashboardPage() {
  const { organization, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const [events, setEvents] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState("");
  // "Try again" adds 1 here, and the effect below loads the events again.
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // If the user leaves the page before the answer comes, we must not update this page.
    let isPageClosed = false;

    // We load the event list and the dashboard numbers at the same time.
    async function loadEvents() {
      try {
        const [eventList, dashboardData] = await Promise.all([getEvents(), getDashboard()]);
        if (!isPageClosed) {
          setEvents(eventList);
          setDashboard(dashboardData);
        }
      } catch (error) {
        if (!isPageClosed) {
          setEventsError(getErrorMessage(error));
        }
      } finally {
        if (!isPageClosed) {
          setIsLoadingEvents(false);
        }
      }
    }

    loadEvents();

    return () => {
      isPageClosed = true;
    };
  }, [reloadCount]);

  function handleRetry() {
    setEventsError("");
    setIsLoadingEvents(true);
    setReloadCount((count) => count + 1);
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    setLogoutError("");

    try {
      // On success ProtectedRoute sees no organization and moves us to /login.
      await logout();
    } catch (error) {
      // If logout fails the cookie is still there, so we must not pretend it worked.
      setLogoutError(getErrorMessage(error));
      setIsLoggingOut(false);
    }
  }

  const { upcomingEvents, pastEvents } = splitEvents(events);
  const hasNoEvents = !isLoadingEvents && !eventsError && events.length === 0;
  const hasEvents = !isLoadingEvents && !eventsError && events.length > 0;

  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-8">
      <header className="mb-8 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {organization.logoUrl && (
            <img
              src={organization.logoUrl}
              alt={`${organization.name} logo`}
              className="h-12 w-12 shrink-0 rounded-md border object-cover"
            />
          )}
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold text-gray-800">{organization.name}</h1>
            <p className="truncate text-sm text-gray-500">{organization.email}</p>
          </div>
        </div>
        <Button variant="secondary" isLoading={isLoggingOut} onClick={handleLogout}>
          Log out
        </Button>
      </header>

      {logoutError && <ErrorMessage message={logoutError} />}

      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">Your events</h2>
        <Link to="/events/new" className={createLinkClasses}>
          Create event
        </Link>
      </div>

      {isLoadingEvents && (
        <div className="flex justify-center py-12 text-indigo-600">
          <Spinner />
        </div>
      )}

      {eventsError && <ErrorMessage message={eventsError} onRetry={handleRetry} />}

      {hasNoEvents && (
        <EmptyState
          title="No events yet"
          message="Create your first event to get its page and registration form ready."
          action={
            <Link to="/events/new" className={createLinkClasses}>
              Create your first event
            </Link>
          }
        />
      )}

      {hasEvents && (
        <>
          <DashboardSummary dashboard={dashboard} />
          <EventSection title="Upcoming" events={upcomingEvents} emptyText="No upcoming events." />
          <EventSection title="Past" events={pastEvents} emptyText="No past events yet." />
        </>
      )}
    </main>
  );
}

export default DashboardPage;
