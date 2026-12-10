import { useEffect, useState } from "react";
import { SearchX } from "lucide-react";
import { useParams } from "react-router";
import { getErrorMessage } from "../api/client.js";
import { getPublicEvent } from "../api/public.js";
import LandingPage from "../components/landing/LandingPage.jsx";
import RegisterSection from "../components/registration/RegisterSection.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";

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
      <main className="flex min-h-screen items-center justify-center text-indigo-600">
        <Spinner />
      </main>
    );
  }

  if (isNotFound) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center p-8">
        <EmptyState icon={SearchX} title="Event not found" message="This event does not exist or is not public." />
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
        <RegisterSection event={event} registration={registration} onSeatsChanged={refreshSeats} />
      </LandingPage>
    </main>
  );
}

export default PublicEventPage;
