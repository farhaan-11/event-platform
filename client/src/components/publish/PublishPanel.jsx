import { useState } from "react";
import { getErrorMessage, getServerFieldErrors } from "../../api/client.js";
import Button from "../ui/Button.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";

// Setup Step 5. Shows the status, the Publish / Unpublish button and,
// once published, the public link. Publish problems come from the server (D18).
function PublishPanel({ event, onPublish, onUnpublish }) {
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [problems, setProblems] = useState([]);

  const isDraft = event.status === "draft";
  const isPublished = event.status === "published";
  const isCancelled = event.status === "cancelled";
  const publicUrl = `${window.location.origin}/event/${event.slug}`;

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

  return (
    <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-800">Publish</h2>
        <p className="text-sm text-gray-500">
          Status: <span className="font-medium capitalize text-gray-800">{event.status}</span>
        </p>
      </div>

      {isDraft && (
        <p className="text-sm text-gray-600">
          Only you can see a draft. Publish it to get a public link that anyone can open.{" "}
          <a
            href={`/events/${event._id}/preview`}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-indigo-600 hover:underline"
          >
            Preview the page first ↗
          </a>
        </p>
      )}

      {isPublished && (
        <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          <p className="mb-1">Your event is live at:</p>
          <a href={publicUrl} target="_blank" rel="noreferrer" className="break-all font-medium underline">
            {publicUrl}
          </a>
        </div>
      )}

      {isCancelled && (
        <p className="text-sm text-gray-600">This event is cancelled, so it cannot be published again.</p>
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
        <Button isLoading={isSaving} onClick={handlePublish}>
          Publish event
        </Button>
      )}

      {isPublished && (
        <Button variant="secondary" isLoading={isSaving} onClick={handleUnpublish}>
          Unpublish
        </Button>
      )}
    </section>
  );
}

export default PublishPanel;
