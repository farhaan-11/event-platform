// /events/:id/manage: one event's home page for the organizer (PDF M9).
// Top: event name + links. Then the stats, then the participants.

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getErrorMessage } from "../api/client.js";
import { getEvent } from "../api/events.js";
import { getEventStats } from "../api/registrations.js";
import { formatDateTime } from "../utils/dateTime.js";
import EventStatusBadge from "../components/EventStatusBadge.jsx";
import StatsCards from "../components/manage/StatsCards.jsx";
import EventActions from "../components/manage/EventActions.jsx";
import ParticipantsSection from "../components/manage/ParticipantsSection.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";

const linkClasses = "text-sm font-medium text-indigo-600 hover:underline";

const secondaryLinkClasses =
  "inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50";

const dashboardLink = (
  <Link to="/dashboard" className={linkClasses}>
    Back to dashboard
  </Link>
);

function ManageEventPage() {
  const { id: eventId } = useParams();

  const [event, setEvent] = useState(null);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isPageClosed = false;

    // We load the event and its stats at the same time, so the page opens faster.
    async function loadEventAndStats() {
      try {
        const [savedEvent, eventStats] = await Promise.all([getEvent(eventId), getEventStats(eventId)]);
        if (!isPageClosed) {
          setEvent(savedEvent);
          setStats(eventStats);
        }
      } catch (error) {
        if (isPageClosed) {
          return;
        }
        // 404 = no such event, or it belongs to another organization.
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

    loadEventAndStats();

    return () => {
      isPageClosed = true;
    };
  }, [eventId, reloadCount]);

  function handleRetry() {
    setLoadError("");
    setIsLoading(true);
    setReloadCount((count) => count + 1);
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
        <EmptyState title="Event not found" message="This event does not exist, or it is not yours." action={dashboardLink} />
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

  const isPublished = event.status === "published";
  const isCancelled = event.status === "cancelled";

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-8">
      <div className="mb-2">{dashboardLink}</div>

      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-2xl font-bold text-gray-800">{event.name}</h1>
            <EventStatusBadge status={event.status} />
          </div>
          <p className="mt-1 text-sm text-gray-500">{formatDateTime(event.startAt)}</p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {/* Only a published event has a public page; drafts give 404 there. */}
          {isPublished && (
            <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer" className={secondaryLinkClasses}>
              View public page
            </a>
          )}
          {/* A cancelled event is read-only (A4), so we hide the edit link. */}
          {!isCancelled && (
            <Link to={`/events/${eventId}/setup`} className={secondaryLinkClasses}>
              Edit event
            </Link>
          )}
        </div>
      </header>

      <EventActions event={event} onEventChange={setEvent} />

      <StatsCards stats={stats} />

      <ParticipantsSection eventId={eventId} eventSlug={event.slug} ticketCategories={event.ticketCategories} />
    </main>
  );
}

export default ManageEventPage;
