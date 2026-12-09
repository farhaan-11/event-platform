import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getErrorMessage } from "../api/client.js";
import { getConfirmation } from "../api/public.js";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { formatDate, formatTime } from "../utils/dateTime.js";

// "Hall A, MG Road, Pune" for offline events, or the online link.
function getLocationText(event) {
  if (event.mode === "online") {
    return event.onlineUrl;
  }

  const parts = [event.venue.name, event.venue.address, event.venue.city];
  const filledParts = parts.filter((part) => part);
  return filledParts.join(", ");
}

// One "label: value" row in the details card.
function DetailRow({ label, children }) {
  return (
    <div className="flex flex-col gap-1 border-b border-gray-100 py-3 sm:flex-row sm:gap-4">
      <dt className="w-28 shrink-0 text-sm text-gray-500">{label}</dt>
      <dd className="break-words text-sm font-medium text-gray-800">{children}</dd>
    </div>
  );
}

// /event/:slug/confirmed/:code: shown after a successful registration (PDF M8).
// The data comes from the server, so a refresh or a shared link shows the same page.
function ConfirmationPage() {
  const { slug, code } = useParams();

  const [confirmation, setConfirmation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isNotFound, setIsNotFound] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // If the visitor leaves before the answer comes, we must not update this page.
    let isPageClosed = false;

    async function loadConfirmation() {
      try {
        const data = await getConfirmation(slug, code);
        if (!isPageClosed) {
          setConfirmation(data);
          document.title = `Registered: ${data.event.name}`;
        }
      } catch (error) {
        if (isPageClosed) {
          return;
        }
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

    loadConfirmation();

    return () => {
      isPageClosed = true;
    };
  }, [slug, code, reloadCount]);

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
        <EmptyState title="Registration not found" message="Please check the link and try again." />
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

  const { event } = confirmation;
  const isCancelled = event.status === "cancelled";
  const isOnline = event.mode === "online";

  return (
    <main className="mx-auto max-w-xl p-4 sm:p-8">
      <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-medium text-green-600">Registration confirmed</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-800">You're registered, {confirmation.name}!</h1>

        {isCancelled && (
          <p className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            This event has been cancelled by the organizer.
          </p>
        )}

        <div className="mt-6 rounded-md bg-gray-50 p-4 text-center">
          <p className="text-sm text-gray-500">Your registration code</p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-gray-900">
            {confirmation.registrationCode}
          </p>
          <p className="mt-1 text-xs text-gray-500">Keep this code. You may need it at the event.</p>
        </div>

        <dl className="mt-6">
          <DetailRow label="Event">{event.name}</DetailRow>
          <DetailRow label="Ticket">{confirmation.ticketCategoryName}</DetailRow>
          <DetailRow label="Date">{formatDate(event.startAt)}</DetailRow>
          <DetailRow label="Time">
            {formatTime(event.startAt)} – {formatTime(event.endAt)}
          </DetailRow>
          <DetailRow label={isOnline ? "Online link" : "Venue"}>{getLocationText(event)}</DetailRow>
        </dl>

        <Link
          to={`/event/${event.slug}`}
          className="mt-6 inline-block text-sm font-medium text-indigo-600 hover:underline"
        >
          Back to event page
        </Link>
      </section>
    </main>
  );
}

export default ConfirmationPage;
