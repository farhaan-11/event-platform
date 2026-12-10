import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getErrorMessage } from "../api/client.js";
import { getEventPreview } from "../api/events.js";
import LandingPage from "../components/landing/LandingPage.jsx";
import RegisterSection from "../components/registration/RegisterSection.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";

// The bar on top, so the organizer always knows this is a preview and not the live page.
function PreviewBar({ eventId, event }) {
  const publicUrl = `${window.location.origin}/event/${event.slug}`;
  const isPublished = event.status === "published";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-900 px-4 py-3 text-sm text-white">
      <p>
        <span className="font-semibold">Preview</span> · Shows the last saved version.{" "}
        {isPublished ? "Live at " : "After you publish, visitors see it at "}
        <span className="break-all font-medium">{publicUrl}</span>
      </p>
      <Link to={`/events/${eventId}/setup`} className="font-medium text-indigo-300 hover:underline">
        ← Back to setup
      </Link>
    </div>
  );
}

// /events/:id/preview: the event page exactly as visitors see it, also for a draft (PDF M4).
// It uses the same LandingPage and RegisterSection as the public page (D20).
function EventPreviewPage() {
  const { id: eventId } = useParams();

  const [previewData, setPreviewData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isNotFound, setIsNotFound] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // If the organizer leaves before the answer comes, we must not update this page.
    let isPageClosed = false;

    async function loadPreview() {
      try {
        const data = await getEventPreview(eventId);
        if (!isPageClosed) {
          setPreviewData(data);
          document.title = `Preview: ${data.event.name}`;
        }
      } catch (error) {
        if (isPageClosed) {
          return;
        }
        // 404 = no such event, or it belongs to another organization (D10).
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

    loadPreview();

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
        <EmptyState title="Event not found" message="This event does not exist or is not yours." />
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

  const { event, registration } = previewData;

  return (
    <main>
      <PreviewBar eventId={eventId} event={event} />

      {event.status === "cancelled" && (
        <p className="bg-red-600 p-3 text-center text-sm font-medium text-white">
          This event has been cancelled.
        </p>
      )}

      <LandingPage event={event}>
        <RegisterSection event={event} registration={registration} isPreview />
      </LandingPage>
    </main>
  );
}

export default EventPreviewPage;
