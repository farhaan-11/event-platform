// The 7 section types an organizer can add (PDF M4), in the order they show in the "Add section" list.
// label = the name in the list and the first title of a new section.

export const sectionTypeOptions = [
  { type: "about", label: "About the Event" },
  { type: "schedule", label: "Event Schedule" },
  { type: "speakers", label: "Speakers / Guests" },
  { type: "sponsors", label: "Sponsors" },
  { type: "venue", label: "Venue Details" },
  { type: "faqs", label: "FAQs" },
  { type: "contact", label: "Contact Information" },
];

// Empty data for each type: the same shape the Zod schema expects (SPEC §1).
function getEmptyData(type) {
  if (type === "about") {
    return { content: "", highlights: [], imageUrl: "" };
  }
  if (type === "venue") {
    return { mapUrl: "", notes: "" };
  }
  if (type === "contact") {
    return { note: "" };
  }
  // schedule, speakers, sponsors and faqs are all lists of items.
  return { items: [] };
}

// A new section has no _id until it is saved, so we give it a clientKey for React.
// Zod drops clientKey before saving (unknown fields are removed), so it never reaches the database.
export function createSection(type) {
  const option = sectionTypeOptions.find((sectionOption) => sectionOption.type === type);

  return {
    clientKey: crypto.randomUUID(),
    type: type,
    title: option.label,
    data: getEmptyData(type),
  };
}

// The types that are not on the page yet. Each type may appear only once (D15).
export function getMissingSectionTypes(sections) {
  const usedTypes = new Set();
  for (const section of sections) {
    usedTypes.add(section.type);
  }

  return sectionTypeOptions.filter((sectionOption) => !usedTypes.has(sectionOption.type));
}

// The name shown on a section card, e.g. "FAQs" for type "faqs".
export function getSectionTypeLabel(type) {
  const option = sectionTypeOptions.find((sectionOption) => sectionOption.type === type);
  if (!option) {
    return type;
  }
  return option.label;
}
