// /events/:id/manage: one event's home page for the organizer (PDF M9).
// Top: event name + links. Then the stats, then the participants.

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, CalendarDays, ExternalLink, MapPin, Pencil, Video } from "lucide-react";
import { getErrorMessage } from "../api/client.js";
import { getEvent } from "../api/events.js";
import { getEventStats } from "../api/registrations.js";
import { formatDateTime } from "../utils/dateTime.js";
import EventStatusBadge from "../components/EventStatusBadge.jsx";
import { StatCards, TicketBreakdown } from "../components/manage/StatsCards.jsx";
import EventActions from "../components/manage/EventActions.jsx";
import ParticipantsSection from "../components/manage/ParticipantsSection.jsx";
import Button from "../components/ui/Button.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";

const dashboardLink = (
  <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600">
    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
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
  const PlaceIcon = event.mode === "online" ? Video : MapPin;
  let placeText = "Online event";
  if (event.mode === "offline") {
    placeText = event.venue.city;
  }

  const headerActions = (
    <div className="flex flex-wrap gap-2">
      {/* Only a published event has a public page; drafts give 404 there. */}
      {isPublished && (
        <Button as="a" href={`/event/${event.slug}`} target="_blank" rel="noreferrer" variant="secondary" size="small">
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          View public page
        </Button>
      )}
      {/* A cancelled event is read-only (A4), so we hide the edit link. */}
      {!isCancelled && (
        <Button as={Link} to={`/events/${eventId}/setup`} variant="secondary" size="small">
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Edit event
        </Button>
      )}
    </div>
  );

  const subtitle = (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <EventStatusBadge status={event.status} />
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="h-4 w-4" aria-hidden="true" />
        {formatDateTime(event.startAt)}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <PlaceIcon className="h-4 w-4" aria-hidden="true" />
        {placeText}
      </span>
    </span>
  );

  return (
    <div>
      <div className="mb-3">{dashboardLink}</div>
      <PageHeader title={event.name} subtitle={subtitle} action={headerActions} />

      <div className="space-y-6">
        <StatCards stats={stats} />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <TicketBreakdown stats={stats} />
          </div>
          <EventActions event={event} onEventChange={setEvent} />
        </div>

        <ParticipantsSection eventId={eventId} eventSlug={event.slug} ticketCategories={event.ticketCategories} />
      </div>
    </div>
  );
}

export default ManageEventPage;
