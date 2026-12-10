import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api/client.js";
import {
  getEvent,
  createEvent,
  updateEvent,
  updateLandingPage,
  updateFormFields,
  updateTickets,
  publishEvent,
  unpublishEvent,
  deleteEvent,
} from "../api/events.js";
import EventDetailsForm, { newEventValues, savedEventValues } from "../components/EventDetailsForm.jsx";
import LandingPageEditor from "../components/landing-editor/LandingPageEditor.jsx";
import FormBuilder from "../components/form-builder/FormBuilder.jsx";
import TicketsForm from "../components/tickets/TicketsForm.jsx";
import PublishPanel from "../components/publish/PublishPanel.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";

// The setup steps, in the PDF demo order (D17).
const setupSteps = [
  { key: "details", label: "1. Details" },
  { key: "landing-page", label: "2. Landing page" },
  { key: "form", label: "3. Form" },
  { key: "tickets", label: "4. Tickets" },
  { key: "publish", label: "5. Publish" },
];

const dashboardLink = (
  <Link to="/dashboard" className="text-sm font-medium text-indigo-600 hover:underline">
    Back to dashboard
  </Link>
);

// The tabs on top. Before the event is saved, only "Details" can be opened.
function StepTabs({ activeStep, onStepChange, isEventSaved }) {
  return (
    <nav className="mb-6 flex gap-2 overflow-x-auto border-b border-gray-200">
      {setupSteps.map((step) => {
        const isActive = step.key === activeStep;
        const isLocked = !isEventSaved && step.key !== "details";

        let classes = "whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium";
        if (isActive) {
          classes = `${classes} border-indigo-600 text-indigo-600`;
        } else {
          classes = `${classes} border-transparent text-gray-500 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-50`;
        }

        return (
          <button
            key={step.key}
            type="button"
            className={classes}
            disabled={isLocked}
            title={isLocked ? "Save the details first" : undefined}
            onClick={() => onStepChange(step.key)}
          >
            {step.label}
          </button>
        );
      })}
    </nav>
  );
}

// /events/new (no id): an empty Step 1 form. Saving creates a draft.
// /events/:id/setup: loads the event, and every step edits it.
function EventSetupPage() {
  const { id: eventId } = useParams();
  const { organization } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [event, setEvent] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(eventId));
  const [loadError, setLoadError] = useState("");
  const [isNotFound, setIsNotFound] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);
  const [activeStep, setActiveStep] = useState("details");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Set by the create step, so we can say "created" once after the page changes.
  const isJustCreated = location.state && location.state.isJustCreated;

  useEffect(() => {
    // A new event has nothing to load.
    if (!eventId) {
      return;
    }

    // If the user leaves the page before the answer comes, we must not update this page.
    let isPageClosed = false;

    async function loadEvent() {
      try {
        const savedEvent = await getEvent(eventId);
        if (!isPageClosed) {
          setEvent(savedEvent);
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

    loadEvent();

    return () => {
      isPageClosed = true;
    };
  }, [eventId, reloadCount]);

  function handleRetry() {
    setLoadError("");
    setIsLoading(true);
    setReloadCount((count) => count + 1);
  }

  // replace: true, so the Back button does not open the empty "new event" form again.
  async function handleCreate(details) {
    const createdEvent = await createEvent(details);
    navigate(`/events/${createdEvent._id}/setup`, {
      replace: true,
      state: { isJustCreated: true },
    });
  }

  async function handleUpdate(details) {
    const updatedEvent = await updateEvent(eventId, details);
    setEvent(updatedEvent);
  }

  // We keep the saved page in the event too, so other steps see the new version.
  async function handleLandingPageSave(landingPage) {
    const savedLandingPage = await updateLandingPage(eventId, landingPage);
    setEvent({ ...event, landingPage: savedLandingPage });
    return savedLandingPage;
  }

  // Same idea for the form fields: other steps see the saved list.
  async function handleFormSave(formFields) {
    const savedFields = await updateFormFields(eventId, formFields);
    setEvent({ ...event, formFields: savedFields });
    return savedFields;
  }

  // The server sends back the whole event, so we keep it as it is.
  async function handleTicketsSave(ticketData) {
    const savedEvent = await updateTickets(eventId, ticketData);
    setEvent(savedEvent);
    return savedEvent;
  }

  // Both send back the whole event, so the status on top updates too.
  async function handlePublish() {
    const publishedEvent = await publishEvent(eventId);
    setEvent(publishedEvent);
  }

  async function handleUnpublish() {
    const draftEvent = await unpublishEvent(eventId);
    setEvent(draftEvent);
  }

  async function handleDelete() {
    const isSure = window.confirm(`Delete "${event.name}"? This cannot be undone.`);
    if (!isSure) {
      return;
    }

    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteEvent(eventId);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      // 409 = the event has registrations. The server's message says to cancel it instead.
      setDeleteError(getErrorMessage(error));
      setIsDeleting(false);
    }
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
        <EmptyState
          title="Event not found"
          message="This event does not exist, or it is not yours."
          action={dashboardLink}
        />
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

  const isEventSaved = Boolean(event);
  let pageTitle = "Create event";
  if (isEventSaved) {
    pageTitle = event.name;
  }

  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-8">
      <div className="mb-2 flex gap-4">
        {dashboardLink}
        {isEventSaved && (
          <Link to={`/events/${eventId}/manage`} className="text-sm font-medium text-indigo-600 hover:underline">
            Manage participants
          </Link>
        )}
        {/* A new tab, so the organizer keeps their place in the setup steps. */}
        {isEventSaved && (
          <Link
            to={`/events/${eventId}/preview`}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            Preview page ↗
          </Link>
        )}
      </div>

      <header className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold text-gray-800">{pageTitle}</h1>
          {isEventSaved && <p className="text-sm capitalize text-gray-500">{event.status}</p>}
        </div>
        {isEventSaved && (
          <Button variant="danger" isLoading={isDeleting} onClick={handleDelete}>
            Delete event
          </Button>
        )}
      </header>

      {deleteError && (
        <div className="mb-4">
          <ErrorMessage message={deleteError} />
        </div>
      )}

      {isJustCreated && (
        <p className="mb-4 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          Event created as a draft. You can now set up the other steps.
        </p>
      )}

      <StepTabs activeStep={activeStep} onStepChange={setActiveStep} isEventSaved={isEventSaved} />

      {activeStep === "details" && !isEventSaved && (
        <EventDetailsForm
          initialValues={newEventValues(organization)}
          submitLabel="Create event"
          onSave={handleCreate}
        />
      )}

      {/* key: a different event gets a fresh form, not the old event's values. */}
      {activeStep === "details" && isEventSaved && (
        <EventDetailsForm
          key={event._id}
          initialValues={savedEventValues(event)}
          submitLabel="Save changes"
          onSave={handleUpdate}
        />
      )}

      {/* These two editors stay mounted and are only hidden, so unsaved edits
          are not lost when the organizer clicks another step tab. */}
      {isEventSaved && (
        <div className={activeStep === "landing-page" ? "" : "hidden"}>
          <LandingPageEditor key={event._id} event={event} onSave={handleLandingPageSave} />
        </div>
      )}

      {isEventSaved && (
        <div className={activeStep === "form" ? "" : "hidden"}>
          <FormBuilder key={event._id} event={event} onSave={handleFormSave} />
        </div>
      )}

      {activeStep === "tickets" && isEventSaved && (
        <TicketsForm key={event._id} event={event} onSave={handleTicketsSave} />
      )}

      {activeStep === "publish" && isEventSaved && (
        <PublishPanel
          key={event._id}
          event={event}
          onPublish={handlePublish}
          onUnpublish={handleUnpublish}
        />
      )}
    </main>
  );
}

export default EventSetupPage;
