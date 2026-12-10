// The event page that visitors see. The setup preview and the public page both use it,
// so the preview always matches the live page (D20).

import "./fonts.js";
import HeroSection from "./HeroSection.jsx";
import AboutSection from "./AboutSection.jsx";
import ScheduleSection from "./ScheduleSection.jsx";
import SpeakersSection from "./SpeakersSection.jsx";
import SponsorsSection from "./SponsorsSection.jsx";
import VenueSection from "./VenueSection.jsx";
import FaqsSection from "./FaqsSection.jsx";
import ContactSection from "./ContactSection.jsx";

// Section type → the component that draws it (D15).
// A new section type only needs one new line here.
const sectionComponents = {
  about: AboutSection,
  schedule: ScheduleSection,
  speakers: SpeakersSection,
  sponsors: SponsorsSection,
  venue: VenueSection,
  faqs: FaqsSection,
  contact: ContactSection,
};

// A section with nothing to show is hidden (SPEC public render rule).
function isSectionEmpty(section) {
  if (section.type === "about") {
    return section.data.content.trim() === "";
  }
  if (section.data.items) {
    return section.data.items.length === 0;
  }
  // Venue and Contact always show the event's own details, so they are never empty.
  return false;
}

// children = what goes at the very bottom (the public page passes the register form, D14).
// It sits inside the theme wrapper, so it gets the page's font, color and background too.
function LandingPage({ event, children }) {
  const { theme, hero, sections } = event.landingPage;

  // We share the color through a CSS variable, so any child can use text-(--page-primary).
  // Zod has checked that primaryColor is a real hex color, so it is safe to put in CSS.
  const themeStyle = {
    "--page-primary": theme.primaryColor,
    fontFamily: `"${theme.fontFamily}", system-ui, sans-serif`,
  };

  // The "dark" class turns on every dark: style inside this page only.
  let pageClasses = "bg-white text-gray-800";
  if (theme.background === "dark") {
    pageClasses = "dark bg-gray-900 text-gray-100";
  }

  return (
    <div className={pageClasses} style={themeStyle}>
      <HeroSection event={event} hero={hero} />

      {sections.map((section) => {
        const SectionComponent = sectionComponents[section.type];

        // An unknown type (e.g. from a newer version) is skipped, so the page never breaks.
        if (!SectionComponent) {
          return null;
        }
        if (isSectionEmpty(section)) {
          return null;
        }

        return <SectionComponent key={section._id || section.clientKey} section={section} event={event} />;
      })}

      {children}
    </div>
  );
}

export default LandingPage;
