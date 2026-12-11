
export const sectionTypeOptions = [
  { type: "about", label: "About the Event" },
  { type: "schedule", label: "Event Schedule" },
  { type: "speakers", label: "Speakers / Guests" },
  { type: "sponsors", label: "Sponsors" },
  { type: "venue", label: "Venue Details" },
  { type: "faqs", label: "FAQs" },
  { type: "contact", label: "Contact Information" },
];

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
  return { items: [] };
}

export function createSection(type) {
  const option = sectionTypeOptions.find((sectionOption) => sectionOption.type === type);

  return {
    clientKey: crypto.randomUUID(),
    type: type,
    title: option.label,
    data: getEmptyData(type),
  };
}

export function getMissingSectionTypes(sections) {
  const usedTypes = new Set();
  for (const section of sections) {
    usedTypes.add(section.type);
  }

  return sectionTypeOptions.filter((sectionOption) => !usedTypes.has(sectionOption.type));
}

export function getSectionTypeLabel(type) {
  const option = sectionTypeOptions.find((sectionOption) => sectionOption.type === type);
  if (!option) {
    return type;
  }
  return option.label;
}
