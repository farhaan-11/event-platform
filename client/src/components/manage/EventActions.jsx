// The organizer's event actions on the Manage page (PDF M7, M9):
// close or reopen registrations, and cancel the event.
// The server checks every rule again; the buttons only hide actions that cannot work.

import { useState } from "react";
import { getErrorMessage } from "../../api/client.js";
import { cancelEvent, closeRegistrations, reopenRegistrations } from "../../api/events.js";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";

// onEventChange gets the updated event from the server after an action works.
function EventActions({ event, onEventChange }) {
  // Which action is running right now ("close", "reopen", "cancel"), or "" for none.
  const [runningAction, setRunningAction] = useState("");
  const [actionError, setActionError] = useState("");

  const isPublished = event.status === "published";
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
      {!isPublished && (
        <p className="mb-3 text-sm text-slate-500">Publish the event to open or close registrations.</p>
      )}

      <div className="flex flex-wrap gap-2">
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
