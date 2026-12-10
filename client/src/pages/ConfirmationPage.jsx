import { useEffect, useState } from "react";
import { SearchX } from "lucide-react";
import { Link, useParams } from "react-router";
import { ArrowLeft, CalendarDays, Check, Clock, Copy, MapPin, Ticket, Video } from "lucide-react";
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

// One detail: a round icon, a small label and the value.
function DetailItem({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
        <dd className="break-words text-sm font-semibold text-slate-900">{children}</dd>
      </div>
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
  const [isCopied, setIsCopied] = useState(false);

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

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(confirmation.registrationCode);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // The browser blocked copying. The code is on screen, so the visitor can copy it by hand.
    }
  }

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
        <EmptyState icon={SearchX} title="Registration not found" message="Please check the link and try again." />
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

  const { event } = confirmation;
  const isCancelled = event.status === "cancelled";
  const isOnline = event.mode === "online";
  const PlaceIcon = isOnline ? Video : MapPin;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-violet-50/40 p-4 sm:p-8">
      <section className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
        {/* The success band: a big tick, so the visitor knows at once it worked. */}
        <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-8 text-center text-white sm:px-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/20 ring-4 ring-white/30">
            <Check className="h-7 w-7" strokeWidth={3} aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-medium text-white/85">Registration confirmed</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">You're in, {confirmation.name}!</h1>
        </div>

        <div className="space-y-6 p-6 sm:p-10">
          {isCancelled && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              This event has been cancelled by the organizer.
            </p>
          )}

          {/* The code sits in a dashed box, like a ticket stub. */}
          <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 p-5 text-center">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Your registration code</p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-widest text-slate-900">
              {confirmation.registrationCode}
            </p>
            <button
              type="button"
              onClick={handleCopyCode}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 shadow-sm ring-1 ring-indigo-200 hover:bg-indigo-50"
            >
              {isCopied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {isCopied ? "Copied" : "Copy code"}
            </button>
            <p className="mt-3 text-xs text-slate-500">Keep this code. You may need it at the event.</p>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">{event.name}</h2>
            <dl className="mt-4 grid gap-5 sm:grid-cols-2">
              <DetailItem icon={Ticket} label="Ticket">
                {confirmation.ticketCategoryName}
              </DetailItem>
              <DetailItem icon={CalendarDays} label="Date">
                {formatDate(event.startAt)}
              </DetailItem>
              <DetailItem icon={Clock} label="Time">
                {formatTime(event.startAt)} – {formatTime(event.endAt)}
              </DetailItem>
              <DetailItem icon={PlaceIcon} label={isOnline ? "Online link" : "Venue"}>
                {getLocationText(event)}
              </DetailItem>
            </dl>
          </div>

          <Link
            to={`/event/${event.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to event page
          </Link>
        </div>
      </section>
    </main>
  );
}

export default ConfirmationPage;
