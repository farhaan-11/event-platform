import { useEffect, useState } from "react";
import { Link } from "react-router";
import { CalendarPlus, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api/client.js";
import { getEvents } from "../api/events.js";
import { getDashboard } from "../api/dashboard.js";
import Button from "../components/ui/Button.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import EventRow from "../components/EventRow.jsx";
import { StatCards, RecentRegistrations } from "../components/dashboard/DashboardSummary.jsx";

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

// The two tabs "Upcoming (2)" and "Past (5)". The active one has a blue line under it.
function EventTabs({ activeTab, onTabChange, upcomingCount, pastCount }) {
  const tabs = [
    { key: "upcoming", label: "Upcoming", count: upcomingCount },
    { key: "past", label: "Past", count: pastCount },
  ];

  return (
    <div className="mb-4 flex gap-6 border-b border-slate-200">
      {tabs.map((tab) => {
        let tabClasses = "border-transparent text-slate-500 hover:text-slate-800";
        if (tab.key === activeTab) {
          tabClasses = "border-indigo-600 text-indigo-700";
        }

        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onTabChange(tab.key)}
            className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition-colors ${tabClasses}`}
          >
            {tab.label}
            <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function DashboardPage() {
  const { organization } = useAuth();

  const [events, setEvents] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [activeTab, setActiveTab] = useState("upcoming");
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

  const { upcomingEvents, pastEvents } = splitEvents(events);
  const hasNoEvents = !isLoadingEvents && !eventsError && events.length === 0;
  const hasEvents = !isLoadingEvents && !eventsError && events.length > 0;

  let shownEvents = upcomingEvents;
  let emptyTabText = "No upcoming events. Create one to see it here.";
  if (activeTab === "past") {
    shownEvents = pastEvents;
    emptyTabText = "No past events yet.";
  }

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${organization.name}`}
        subtitle="Here is what is happening with your events."
        action={
          <Button as={Link} to="/events/new" variant="gradient">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create event
          </Button>
        }
      />

      {isLoadingEvents && (
        <div className="flex justify-center py-16 text-indigo-600">
          <Spinner />
        </div>
      )}

      {eventsError && <ErrorMessage message={eventsError} onRetry={handleRetry} />}

      {hasNoEvents && (
        <EmptyState
          icon={CalendarPlus}
          title="No events yet"
          message="Create your first event to get its page and registration form ready."
          action={
            <Button as={Link} to="/events/new" variant="gradient">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create your first event
            </Button>
          }
        />
      )}

      {hasEvents && (
        <div className="space-y-6">
          <StatCards counts={dashboard.counts} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="lg:col-span-2">
              <EventTabs
                activeTab={activeTab}
                onTabChange={setActiveTab}
                upcomingCount={upcomingEvents.length}
                pastCount={pastEvents.length}
              />

              {shownEvents.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 bg-white py-10 text-center text-sm text-slate-500">
                  {emptyTabText}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {shownEvents.map((event) => (
                  <EventRow key={event.id} event={event} />
                ))}
              </div>
            </section>

            <RecentRegistrations registrations={dashboard.recentRegistrations} />
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
