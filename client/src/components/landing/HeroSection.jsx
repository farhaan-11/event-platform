import { formatDate, formatTime } from "../../utils/dateTime.js";

// "Online event", or the venue name and city for an offline event.
function getLocationText(event) {
  if (event.mode === "online") {
    return "Online event";
  }
  return `${event.venue.name}, ${event.venue.city}`;
}

// The top of the page (D14): banner, logo, heading, date and place.
// It is always first, so the organizer cannot move or remove it.
function HeroSection({ event, hero }) {
  // Events are one day (A10), so one date and two times are enough.
  const dateText = formatDate(event.startAt);
  const timeText = `${formatTime(event.startAt)} – ${formatTime(event.endAt)}`;

  return (
    <header>
      {/* No banner: we show a strip in the theme color, so the page still has a top. */}
      {event.bannerUrl ? (
        <img src={event.bannerUrl} alt="" className="h-56 w-full object-cover sm:h-72" />
      ) : (
        <div className="h-24 w-full bg-(--page-primary)" />
      )}

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {event.logoUrl && (
          <img
            src={event.logoUrl}
            alt=""
            className="mb-4 h-16 w-16 rounded-lg border border-gray-200 bg-white object-contain dark:border-gray-700"
          />
        )}

        <h1 className="text-3xl font-bold sm:text-4xl">{hero.heading}</h1>
        {hero.subheading && (
          <p className="mt-2 text-lg text-gray-600 dark:text-gray-300">{hero.subheading}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm font-medium text-(--page-primary)">
          <span>{dateText}</span>
          <span>{timeText}</span>
          <span>{getLocationText(event)}</span>
        </div>
      </div>
    </header>
  );
}

export default HeroSection;
