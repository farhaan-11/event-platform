import SectionBlock from "./SectionBlock.jsx";

const linkClasses = "text-(--page-primary) hover:underline";

// The place part. It reads the event's own venue or online link from Step 1 (D16),
// so a change in Step 1 shows here at once.
function EventPlace({ event }) {
  // For an online event the "venue" is the online link (A9).
  if (event.mode === "online") {
    return (
      <div>
        <p className="font-semibold">Online event</p>
        <a href={event.onlineUrl} target="_blank" rel="noopener noreferrer" className={`${linkClasses} break-all`}>
          {event.onlineUrl}
        </a>
      </div>
    );
  }

  return (
    <div>
      <p className="font-semibold">{event.venue.name}</p>
      <p>{event.venue.address}</p>
      <p>{event.venue.city}</p>
    </div>
  );
}

// Venue Details: the place, an optional map link and the organizer's notes.
function VenueSection({ section, event }) {
  const { mapUrl, notes } = section.data;

  return (
    <SectionBlock title={section.title}>
      <EventPlace event={event} />

      {mapUrl && (
        <a href={mapUrl} target="_blank" rel="noopener noreferrer" className={`mt-3 inline-block font-medium ${linkClasses}`}>
          Open in maps →
        </a>
      )}

      {notes && <p className="mt-4 whitespace-pre-line text-gray-600 dark:text-gray-300">{notes}</p>}
    </SectionBlock>
  );
}

export default VenueSection;
