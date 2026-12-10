// The organizer's event actions on the Manage page (PDF M9):
// publish, unpublish, close/reopen registrations, cancel and delete.
// The server checks every rule again; the buttons only hide actions that cannot work.

import { useState } from "react";
import { useNavigate } from "react-router";
import { getErrorMessage } from "../../api/client.js";
import {
  cancelEvent,
  closeRegistrations,
  deleteEvent,
  publishEvent,
  reopenRegistrations,
  unpublishEvent,
} from "../../api/events.js";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";

// onEventChange gets the updated event from the server after an action works.
function EventActions({ event, onEventChange }) {
  const navigate = useNavigate();
  // Which action is running right now ("publish", "close", …), or "" for none.
  const [runningAction, setRunningAction] = useState("");
  const [actionError, setActionError] = useState("");

  const isPublished = event.status === "published";
  const isDraft = event.status === "draft";
  const isCancelled = event.status === "cancelled";

  // We run one action at a time and show the server's message if it fails.
  async function runAction(actionName, sendRequest) {
    setActionError("");
    setRunningAction(actionName);
    try {
      const updatedEvent = await sendRequest(event._id);
      onEventChange(updatedEvent);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setRunningAction("");
    }
  }

  function handlePublish() {
    runAction("publish", publishEvent);
  }

  function handleUnpublish() {
    // Unpublishing after people have signed up would surprise them, so we ask once.
    const isSure = window.confirm(
      "Unpublish this event? The public page will show a 404 until you publish again. The server blocks this if anyone has already registered."
    );
    if (!isSure) {
      return;
    }
    runAction("unpublish", unpublishEvent);
  }

  function handleClose() {
    runAction("close", closeRegistrations);
  }

  function handleReopen() {
    runAction("reopen", reopenRegistrations);
  }

  function handleCancel() {
    // Cancel cannot be undone (A4), so we ask once more.
    const isSure = window.confirm(
      "Cancel this event? This cannot be undone. Nobody can register, and the event can no longer be edited. Existing registrations are kept."
    );
    if (!isSure) {
      return;
    }
    runAction("cancel", cancelEvent);
  }

  // Delete goes back to the dashboard, because this page is about to go away.
  // The server returns 409 if the event has registrations (then cancel instead).
  async function handleDelete() {
    const isSure = window.confirm(`Delete "${event.name}"? This cannot be undone.`);
    if (!isSure) {
      return;
    }

    setActionError("");
    setRunningAction("delete");
    try {
      await deleteEvent(event._id);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setActionError(getErrorMessage(error));
      setRunningAction("");
    }
  }

  // A cancelled event has no actions left. We only explain what it means.
  if (isCancelled) {
    return (
      <section className="h-full rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        <h2 className="mb-1 text-base font-semibold">Event cancelled</h2>
        This event is cancelled. It can no longer be edited, and nobody can register.
        You can still see and export the participants below.
      </section>
    );
  }

  const isBusy = runningAction !== "";

  return (
    <Card as="section" className="h-full">
      <h2 className="mb-1 text-base font-semibold text-slate-900">Event actions</h2>

      {isPublished && event.registrationsClosed && (
        <p className="mb-3 text-sm text-amber-700">Registrations are closed. Visitors see the page but cannot register.</p>
      )}
      {isPublished && !event.registrationsClosed && (
        <p className="mb-3 text-sm text-slate-500">Registrations are open while seats and dates allow.</p>
      )}
      {isDraft && (
        <p className="mb-3 text-sm text-slate-500">This event is a draft. Publish it to open the public page.</p>
      )}

      <div className="flex flex-wrap gap-2">
        {isDraft && (
          <Button variant="primary" isLoading={runningAction === "publish"} disabled={isBusy} onClick={handlePublish}>
            Publish event
          </Button>
        )}
        {isPublished && (
          <Button variant="secondary" isLoading={runningAction === "unpublish"} disabled={isBusy} onClick={handleUnpublish}>
            Unpublish
          </Button>
        )}
        {isPublished && !event.registrationsClosed && (
          <Button variant="secondary" isLoading={runningAction === "close"} disabled={isBusy} onClick={handleClose}>
            Close registrations
          </Button>
        )}
        {isPublished && event.registrationsClosed && (
          <Button variant="secondary" isLoading={runningAction === "reopen"} disabled={isBusy} onClick={handleReopen}>
            Reopen registrations
          </Button>
        )}
        <Button variant="danger" isLoading={runningAction === "cancel"} disabled={isBusy} onClick={handleCancel}>
          Cancel event
        </Button>
        <Button
          variant="secondary"
          className="text-red-600 hover:bg-red-50"
          isLoading={runningAction === "delete"}
          disabled={isBusy}
          onClick={handleDelete}
        >
          Delete
        </Button>
      </div>

      {actionError && (
        <div className="mt-3">
          <ErrorMessage message={actionError} />
        </div>
      )}
    </Card>
  );
}

export default EventActions;
