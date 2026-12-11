import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ArrowLeft, Check, ExternalLink, Trash2, Users } from "lucide-react";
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
import Card from "../components/ui/Card.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import EventStatusBadge from "../components/EventStatusBadge.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Spinner from "../components/ui/Spinner.jsx";

const setupSteps = [
  { key: "details", label: "Details", title: "Event details", description: "The basics visitors see on your page." },
  { key: "landing-page", label: "Landing page", title: "Landing page", description: "Build the public page: sections, images and colors." },
  { key: "form", label: "Form", title: "Registration form", description: "Choose what you ask from participants." },
  { key: "tickets", label: "Tickets", title: "Tickets and dates", description: "Ticket types, seats and when registration is open." },
  { key: "publish", label: "Publish", title: "Publish", description: "Check everything and share your event link." },
];

const dashboardLink = (
  <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600">
    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
    Back to dashboard
  </Link>
);

function isStepDone(stepKey, event) {
  if (!event) {
    return false;
  }
  if (stepKey === "details") {
    return true;
  }
  if (stepKey === "tickets") {
    return event.ticketCategories.length > 0;
  }
  if (stepKey === "publish") {
    return event.status === "published";
  }
  return false;
}

function Stepper({ activeStep, onStepChange, event }) {
  const isEventSaved = Boolean(event);

  return (
    <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 shadow-sm lg:sticky lg:top-6 lg:flex-col lg:overflow-visible">
      {setupSteps.map((step, index) => {
        const isActive = step.key === activeStep;
        const isLocked = !isEventSaved && step.key !== "details";
        const isDone = isStepDone(step.key, event);

        let rowClasses = "text-slate-600 hover:bg-slate-50";
        let circleClasses = "bg-slate-100 text-slate-500";
        if (isDone) {
          circleClasses = "bg-emerald-100 text-emerald-700";
        }
        if (isActive) {
          rowClasses = "bg-indigo-50 text-indigo-700";
          circleClasses = "bg-indigo-600 text-white";
        }

        return (
          <button
            key={step.key}
            type="button"
            disabled={isLocked}
            title={isLocked ? "Save the details first" : undefined}
            onClick={() => onStepChange(step.key)}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${rowClasses}`}
          >
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${circleClasses}`}>
              {isDone && !isActive ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
            </span>
            <span className="whitespace-nowrap">{step.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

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

  const isJustCreated = location.state && location.state.isJustCreated;

  useEffect(() => {
    if (!eventId) {
      return;
    }

    setIsLoading(true);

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

  async function handleLandingPageSave(landingPage) {
    const savedLandingPage = await updateLandingPage(eventId, landingPage);
    setEvent({ ...event, landingPage: savedLandingPage });
    return savedLandingPage;
  }

  async function handleFormSave(formFields) {
    const savedFields = await updateFormFields(eventId, formFields);
    setEvent({ ...event, formFields: savedFields });
    return savedFields;
  }

  async function handleTicketsSave(ticketData) {
    const savedEvent = await updateTickets(eventId, ticketData);
    setEvent(savedEvent);
    return savedEvent;
  }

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
  const currentStep = setupSteps.find((step) => step.key === activeStep);

  let headerActions = null;
  if (isEventSaved) {
    headerActions = (
      <div className="flex flex-wrap gap-2">
        <Button as={Link} to={`/events/${eventId}/manage`} variant="secondary" size="small">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          Participants
        </Button>
        <Button as={Link} to={`/events/${eventId}/preview`} target="_blank" rel="noreferrer" variant="secondary" size="small">
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          Preview
        </Button>
        <Button variant="secondary" size="small" className="text-red-600 hover:bg-red-50" isLoading={isDeleting} onClick={handleDelete}>
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3">{dashboardLink}</div>

      <PageHeader
        title={pageTitle}
        subtitle={isEventSaved ? <EventStatusBadge status={event.status} /> : "Fill in the details to create a draft."}
        action={headerActions}
      />

      {deleteError && (
        <div className="mb-4">
          <ErrorMessage message={deleteError} />
        </div>
      )}

      {isJustCreated && (
        <p className="mb-4 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <Check className="h-4 w-4" aria-hidden="true" />
          Event created as a draft. You can now set up the other steps.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <Stepper activeStep={activeStep} onStepChange={setActiveStep} event={event} />

        <Card as="section">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-semibold text-slate-900">{currentStep.title}</h2>
            <p className="mt-1 text-sm text-slate-500">{currentStep.description}</p>
          </div>

          {activeStep === "details" && !isEventSaved && (
            <EventDetailsForm
              isNew
              initialValues={newEventValues(organization)}
              submitLabel="Create event"
              onSave={handleCreate}
            />
          )}

          {activeStep === "details" && isEventSaved && (
            <EventDetailsForm
              key={event._id}
              initialValues={savedEventValues(event)}
              submitLabel="Save changes"
              onSave={handleUpdate}
            />
          )}

          {/* hidden, not unmounted, so unsaved edits stay */}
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
        </Card>
      </div>
    </div>
  );
}

export default EventSetupPage;
