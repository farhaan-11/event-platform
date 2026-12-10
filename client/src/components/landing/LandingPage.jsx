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

// children = the register card (the public page passes it, D14). It sits inside the theme wrapper,
// so it gets the page's font, color and background too.
// On a wide screen the sections take two thirds and the card sticks on the right.
// On a phone the card comes after the sections. Without children (the setup preview) the sections use the full width.
function LandingPage({ event, children }) {
  const { theme, hero, sections } = event.landingPage;

  // We share the color through a CSS variable, so any child can use text-(--page-primary).
  // Zod has checked that primaryColor is a real hex color, so it is safe to put in CSS.
  const themeStyle = {
    "--page-primary": theme.primaryColor,
    fontFamily: `"${theme.fontFamily}", system-ui, sans-serif`,
  };

  // The "dark" class turns on every dark: style inside this page only.
  let pageClasses = "bg-gray-50 text-gray-800";
  if (theme.background === "dark") {
    pageClasses = "dark bg-gray-900 text-gray-100";
  }

  let layoutClasses = "mx-auto max-w-4xl px-4 pb-4 pt-10 sm:px-6";
  if (children) {
    layoutClasses = "mx-auto grid max-w-6xl items-start gap-8 px-4 pb-24 pt-10 sm:px-6 lg:grid-cols-3 lg:px-8 lg:pb-10";
  }

  return (
    <div className={pageClasses} style={themeStyle}>
      <HeroSection event={event} hero={hero} />

      <div className={layoutClasses}>
        <div className="min-w-0 lg:col-span-2">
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
        </div>

        {children && <aside className="min-w-0 lg:col-span-1">{children}</aside>}
      </div>

      <footer className="border-t border-gray-200 py-6 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
        Powered by Event Platform
      </footer>

      {/* On a phone the card is far down the page, so a button stays at the bottom. */}
      {children && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white/95 p-3 backdrop-blur lg:hidden">
          <a
            href="#register"
            className="block rounded-lg bg-(--page-primary) py-3 text-center text-sm font-semibold text-white shadow"
          >
            Register now
          </a>
        </div>
      )}
    </div>
  );
}

export default LandingPage;
