// What a new event starts with (D22), so the organizer never sees an empty form
// or an empty page. Each function returns new objects, so two events never share one.

export function defaultFormFields() {
  return [
    { key: "name", label: "Full Name", type: "text", required: true, isSystem: true },
    { key: "email", label: "Email", type: "email", required: true, isSystem: true },
    // Phone is not a system field: the organizer may remove it.
    { key: "phone", label: "Phone", type: "phone", required: true, isSystem: false },
  ];
}

// The page heading starts as the event name, and About starts with the event description.
export function defaultLandingPage(eventName, eventDescription) {
  return {
    template: "classic",
    hero: { heading: eventName, subheading: "" },
    sections: [
      {
        type: "about",
        title: "About",
        data: { content: eventDescription, highlights: [], imageUrl: "" },
      },
      {
        type: "schedule",
        title: "Schedule",
        data: { items: [] },
      },
      {
        type: "contact",
        title: "Contact",
        data: { note: "" },
      },
    ],
  };
}
