import SectionBlock from "./SectionBlock.jsx";

// Contact: shows the event's own organizer details from Step 1 (D16), plus the organizer's note.
// Nothing is copied into the section, so a change in Step 1 shows here at once.
function ContactSection({ section, event }) {
  const { note } = section.data;

  return (
    <SectionBlock title={section.title}>
      {note && <p className="mb-4 whitespace-pre-line">{note}</p>}

      <dl className="space-y-1">
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-gray-500 dark:text-gray-400">Organizer</dt>
          <dd className="font-semibold">{event.organizerName}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-gray-500 dark:text-gray-400">Email</dt>
          <dd>
            <a href={`mailto:${event.contactEmail}`} className="text-(--page-primary) hover:underline">
              {event.contactEmail}
            </a>
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-gray-500 dark:text-gray-400">Phone</dt>
          <dd>
            <a href={`tel:${event.contactPhone}`} className="text-(--page-primary) hover:underline">
              {event.contactPhone}
            </a>
          </dd>
        </div>
      </dl>
    </SectionBlock>
  );
}

export default ContactSection;
