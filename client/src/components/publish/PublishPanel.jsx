import { useState } from "react";
import { Check, Copy, ExternalLink, Rocket, X } from "lucide-react";
import { getErrorMessage, getServerFieldErrors } from "../../api/client.js";
import Button from "../ui/Button.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";

// The same checks the server makes before publishing (D18), so the organizer
// sees what is missing before pressing the button. The server still checks again.
function getChecklist(event) {
  const hasTickets = event.ticketCategories.length > 0;
  const hasStart = Boolean(event.registrationStartAt);
  const hasEnd = Boolean(event.registrationEndAt);

  let closesAfterOpens = false;
  if (hasStart && hasEnd) {
    closesAfterOpens = new Date(event.registrationStartAt) < new Date(event.registrationEndAt);
  }

  let closesBeforeEventEnds = false;
  if (hasEnd) {
    closesBeforeEventEnds = new Date(event.registrationEndAt) <= new Date(event.endAt);
  }

  return [
    { text: "At least one ticket category", isDone: hasTickets },
    { text: "Registration opening date is set", isDone: hasStart },
    { text: "Registration closing date is set", isDone: hasEnd },
    { text: "Registration closes after it opens", isDone: closesAfterOpens },
    { text: "Registration closes before the event ends", isDone: closesBeforeEventEnds },
  ];
}

// Setup Step 5. Shows the checklist, the Publish / Unpublish button and,
// once published, the public link. Publish problems also come from the server (D18).
function PublishPanel({ event, onPublish, onUnpublish }) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [problems, setProblems] = useState([]);
  const [isCopied, setIsCopied] = useState(false);

  const isDraft = event.status === "draft";
  const isPublished = event.status === "published";
  const isCancelled = event.status === "cancelled";
  const publicUrl = `${window.location.origin}/event/${event.slug}`;
  const checklist = getChecklist(event);
  const isReady = checklist.every((item) => item.isDone);

  // We run the chosen action and show its error, so both buttons share one flow.
  async function runAction(action) {
    setIsSaving(true);
    setErrorMessage("");
    setProblems([]);

    try {
      await action();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));

      // A 400 lists every failed publish check, e.g. { ticketCategories: "Add at least 1 ..." }.
      const fieldErrors = getServerFieldErrors(error);
      if (fieldErrors) {
        setProblems(Object.values(fieldErrors));
      }
    } finally {
      setIsSaving(false);
    }
  }

  function handlePublish() {
    runAction(onPublish);
  }

  function handleUnpublish() {
    const isSure = window.confirm("Unpublish this event? The public page will stop working.");
    if (!isSure) {
      return;
    }
    runAction(onUnpublish);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // The browser blocked copying. The link is still visible, so the organizer can copy it by hand.
    }
  }

  return (
    <div className="space-y-6">
      {isDraft && (
        <>
          <div>
            <h3 className="mb-3 text-sm font-semibold text-slate-900">Before you publish</h3>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {checklist.map((item) => (
                <li key={item.text} className="flex items-center gap-3 px-4 py-3 text-sm">
                  {item.isDone ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100 text-red-600">
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}
                  <span className={item.isDone ? "text-slate-700" : "font-medium text-slate-900"}>{item.text}</span>
                </li>
              ))}
            </ul>
            {!isReady && <p className="mt-2 text-xs text-slate-500">Fix the red items in the Tickets step first.</p>}
          </div>

          <p className="text-sm text-slate-600">
            Only you can see a draft. Publish it to get a public link that anyone can open.{" "}
            <a
              href={`/events/${event._id}/preview`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline"
            >
              Preview the page first
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </p>
        </>
      )}

      {isPublished && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-800">
            <Rocket className="h-4 w-4" aria-hidden="true" />
            Your event is live
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 text-sm font-medium text-indigo-700 ring-1 ring-emerald-200 hover:underline"
            >
              {publicUrl}
            </a>
            <Button variant="secondary" size="small" onClick={handleCopy}>
              {isCopied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {isCopied ? "Copied" : "Copy link"}
            </Button>
          </div>
        </div>
      )}

      {isCancelled && (
        <p className="text-sm text-slate-600">This event is cancelled, so it cannot be published again.</p>
      )}

      {errorMessage && <ErrorMessage message={errorMessage} />}

      {problems.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm text-red-700">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}

      {isDraft && (
        <Button variant="gradient" isLoading={isSaving} disabled={!isReady} onClick={handlePublish}>
          Publish event
        </Button>
      )}

      {isPublished && (
        <Button variant="secondary" isLoading={isSaving} onClick={handleUnpublish}>
          Unpublish
        </Button>
      )}
    </div>
  );
}

export default PublishPanel;
