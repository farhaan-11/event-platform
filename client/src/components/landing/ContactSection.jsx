import { Mail, Phone, User } from "lucide-react";
import SectionBlock from "./SectionBlock.jsx";

// One contact row: a round icon in the theme color, a small label, and the value.
function ContactItem({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--page-primary)/10 text-(--page-primary)">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</p>
        <div className="truncate text-sm font-semibold">{children}</div>
      </div>
    </div>
  );
}

// Contact: shows the event's own organizer details from Step 1 (D16), plus the organizer's note.
// Nothing is copied into the section, so a change in Step 1 shows here at once.
function ContactSection({ section, event }) {
  const { note } = section.data;

  return (
    <SectionBlock title={section.title}>
      {note && <p className="mb-5 whitespace-pre-line text-gray-600 dark:text-gray-300">{note}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        <ContactItem icon={User} label="Organizer">
          {event.organizerName}
        </ContactItem>
        <ContactItem icon={Mail} label="Email">
          <a href={`mailto:${event.contactEmail}`} className="hover:text-(--page-primary) hover:underline">
            {event.contactEmail}
          </a>
        </ContactItem>
        <ContactItem icon={Phone} label="Phone">
          <a href={`tel:${event.contactPhone}`} className="hover:text-(--page-primary) hover:underline">
            {event.contactPhone}
          </a>
        </ContactItem>
      </div>
    </SectionBlock>
  );
}

export default ContactSection;
