
import { useEffect, useState } from "react";
import { getErrorMessage } from "../../api/client.js";
import {
  getRegistrations,
  downloadRegistrationsCsv,
  downloadRegistrationsExcel,
} from "../../api/registrations.js";
import { Download } from "lucide-react";
import Button from "../ui/Button.jsx";
import Card from "../ui/Card.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";
import Spinner from "../ui/Spinner.jsx";
import ParticipantFilters from "./ParticipantFilters.jsx";
import ParticipantTable from "./ParticipantTable.jsx";
import ParticipantDetailModal from "./ParticipantDetailModal.jsx";

// debounce: wait after the last key press
const SEARCH_DELAY_MS = 400;

const emptyFilters = { search: "", ticketCategoryId: "", from: "", to: "" };

function ParticipantsSection({ eventId, eventSlug, ticketCategories }) {
  const [searchText, setSearchText] = useState("");
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);

  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  const [openRegistrationId, setOpenRegistrationId] = useState(null);

  const [exportingFormat, setExportingFormat] = useState("");
  const [exportError, setExportError] = useState("");

  function handleFilterChange(filterName, value) {
    setFilters((oldFilters) => ({ ...oldFilters, [filterName]: value }));
    setPage(1);
    setExportError("");
  }

  useEffect(() => {
    const cleanSearch = searchText.trim();

    if (cleanSearch === filters.search) {
      return;
    }

    const timer = setTimeout(() => {
      handleFilterChange("search", cleanSearch);
    }, SEARCH_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [searchText, filters.search]);

  useEffect(() => {
    // ignore old slow answers
    let isStale = false;

    async function loadParticipants() {
      setIsLoading(true);
      setLoadError("");

      try {
        const pageResult = await getRegistrations(eventId, filters, page);
        if (!isStale) {
          setResult(pageResult);
        }
      } catch (error) {
        if (!isStale) {
          setLoadError(getErrorMessage(error));
        }
      } finally {
        if (!isStale) {
          setIsLoading(false);
        }
      }
    }

    loadParticipants();

    return () => {
      isStale = true;
    };
  }, [eventId, filters, page, reloadCount]);

  function handleClearFilters() {
    setSearchText("");
    setFilters(emptyFilters);
    setPage(1);
  }

  async function handleExport(format) {
    setExportingFormat(format);
    setExportError("");
    try {
      if (format === "excel") {
        await downloadRegistrationsExcel(eventId, filters, `${eventSlug}-participants.xlsx`);
      } else {
        await downloadRegistrationsCsv(eventId, filters, `${eventSlug}-participants.csv`);
      }
    } catch (error) {
      setExportError(getErrorMessage(error));
    } finally {
      setExportingFormat("");
    }
  }

  function handleRetry() {
    setLoadError("");
    setReloadCount((count) => count + 1);
  }

  const hasActiveFilter = Boolean(filters.search || filters.ticketCategoryId || filters.from || filters.to);
  const isFirstLoad = isLoading && !result;
  const hasRows = result && result.items.length > 0;
  const hasNoRows = result && !loadError && result.items.length === 0;
  const canExport = Boolean(result) && result.items.length > 0;

  return (
    <Card as="section">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Participants</h2>
          {result && <p className="text-sm text-slate-500">{result.total} in this list</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            isLoading={exportingFormat === "csv"}
            disabled={exportingFormat !== "" || !canExport}
            onClick={() => handleExport("csv")}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </Button>
          <Button
            variant="secondary"
            isLoading={exportingFormat === "excel"}
            disabled={exportingFormat !== "" || !canExport}
            onClick={() => handleExport("excel")}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Excel
          </Button>
        </div>
      </div>

      {exportError && (
        <div className="mb-4">
          <ErrorMessage message={exportError} />
        </div>
      )}

      <ParticipantFilters
        searchText={searchText}
        filters={filters}
        ticketCategories={ticketCategories}
        onSearchTextChange={setSearchText}
        onFilterChange={handleFilterChange}
        onClear={handleClearFilters}
      />

      {isFirstLoad && (
        <div className="flex justify-center py-12 text-indigo-600">
          <Spinner />
        </div>
      )}

      {loadError && <ErrorMessage message={loadError} onRetry={handleRetry} />}

      {hasRows && !loadError && (
        <div className={isLoading ? "opacity-60" : ""}>
          <ParticipantTable result={result} onOpen={setOpenRegistrationId} onPageChange={setPage} />
        </div>
      )}

      {hasNoRows && hasActiveFilter && (
        <EmptyState title="No matches" message="No participant matches these filters. Try changing or clearing them." />
      )}
      {hasNoRows && !hasActiveFilter && (
        <EmptyState title="No registrations yet" message="People who register on the event page will show up here." />
      )}

      {openRegistrationId && (
        <ParticipantDetailModal
          eventId={eventId}
          registrationId={openRegistrationId}
          onClose={() => setOpenRegistrationId(null)}
        />
      )}
    </Card>
  );
}

export default ParticipantsSection;
