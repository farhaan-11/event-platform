
import "./fonts.js";
import HeroSection from "./HeroSection.jsx";
import AboutSection from "./AboutSection.jsx";
import ScheduleSection from "./ScheduleSection.jsx";
import SpeakersSection from "./SpeakersSection.jsx";
import SponsorsSection from "./SponsorsSection.jsx";
import VenueSection from "./VenueSection.jsx";
import FaqsSection from "./FaqsSection.jsx";
import ContactSection from "./ContactSection.jsx";

const sectionComponents = {
  about: AboutSection,
  schedule: ScheduleSection,
  speakers: SpeakersSection,
  sponsors: SponsorsSection,
  venue: VenueSection,
  faqs: FaqsSection,
  contact: ContactSection,
};

function isSectionEmpty(section) {
  if (section.type === "about") {
    return section.data.content.trim() === "";
  }
  if (section.data.items) {
    return section.data.items.length === 0;
  }
  return false;
}

function LandingPage({ event, children }) {
  const { theme, hero, sections } = event.landingPage;

  const themeStyle = {
    "--page-primary": theme.primaryColor,
    fontFamily: `"${theme.fontFamily}", system-ui, sans-serif`,
  };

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
