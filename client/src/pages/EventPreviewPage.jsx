import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Eye, SearchX } from "lucide-react";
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
    <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg">
      <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-semibold text-slate-900">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Preview
        </span>
        <span className="text-slate-300">Shows the last saved version.</span>
        <span className="text-slate-400">{isPublished ? "Live at" : "After you publish:"}</span>
        <span className="break-all font-medium">{publicUrl}</span>
      </p>
      <Link
        to={`/events/${eventId}/setup`}
        className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 font-medium text-white hover:bg-white/20"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to setup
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
      <main className="flex min-h-screen items-center justify-center text-indigo-600">
        <Spinner />
      </main>
    );
  }

  if (isNotFound) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center p-8">
        <EmptyState icon={SearchX} title="Event not found" message="This event does not exist or is not yours." />
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center p-8">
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
