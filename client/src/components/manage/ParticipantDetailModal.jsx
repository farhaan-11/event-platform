
import { useEffect, useState } from "react";
import { getErrorMessage } from "../../api/client.js";
import { getRegistration } from "../../api/registrations.js";
import { formatDateTime } from "../../utils/dateTime.js";
import { X } from "lucide-react";
import ErrorMessage from "../ui/ErrorMessage.jsx";
import Spinner from "../ui/Spinner.jsx";

function formatAnswerValue(value) {
  if (value === null || value === undefined || value === "") {
    return "Not answered";
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return "Not answered";
    }
    return value.join(", ");
  }
  return String(value);
}

function DetailLine({ label, value }) {
  return (
    <div className="border-t border-slate-100 py-2 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="break-words text-sm text-slate-800 sm:col-span-2">{value}</dd>
    </div>
  );
}

function ParticipantDetailModal({ eventId, registrationId, onClose }) {
  const [registration, setRegistration] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let isClosed = false;

    async function loadRegistration() {
      try {
        const loaded = await getRegistration(eventId, registrationId);
        if (!isClosed) {
          setRegistration(loaded);
        }
      } catch (error) {
        if (!isClosed) {
          setLoadError(getErrorMessage(error));
        }
      } finally {
        if (!isClosed) {
          setIsLoading(false);
        }
      }
    }

    loadRegistration();

    return () => {
      isClosed = true;
    };
  }, [eventId, registrationId]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="participant-detail-title"
        className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id="participant-detail-title" className="text-lg font-semibold text-slate-900">
            Participant details
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {isLoading && (
          <div className="flex justify-center py-8 text-indigo-600">
            <Spinner />
          </div>
        )}

        {loadError && <ErrorMessage message={loadError} />}

        {registration && (
          <>
            <dl className="mb-6">
              <DetailLine label="Registration code" value={registration.registrationCode} />
              <DetailLine label="Ticket" value={registration.ticketCategoryName} />
              <DetailLine label="Registered at" value={formatDateTime(registration.createdAt)} />
            </dl>

            <h3 className="mb-1 text-sm font-semibold text-slate-700">Answers</h3>
            <dl>
              {(registration.answers || []).map((answer) => (
                <DetailLine key={answer.fieldId} label={answer.label} value={formatAnswerValue(answer.value)} />
              ))}
            </dl>
          </>
        )}
      </div>
    </div>
  );
}

export default ParticipantDetailModal;
