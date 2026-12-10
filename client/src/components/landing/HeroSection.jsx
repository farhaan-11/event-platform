import { CalendarDays, Clock, MapPin, Ticket, Video } from "lucide-react";
import { formatDate, formatTime } from "../../utils/dateTime.js";
import { seatsLeftText } from "../registration/TicketPicker.jsx";

// "Online event", or the venue name and city for an offline event.
function getLocationText(event) {
  if (event.mode === "online") {
    return "Online event";
  }
  return `${event.venue.name}, ${event.venue.city}`;
}

// One cell of the facts card: a round icon in the theme color, a small label and the value.
function Fact({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--page-primary)/10 text-(--page-primary)">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</p>
        <p className="truncate text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}

// The top of the page (D14): banner, logo, heading, and a card with the date, time and place.
// It is always first, so the organizer cannot move or remove it.
function HeroSection({ event, hero }) {
  // Events are one day (A10), so one date and two times are enough.
  const dateText = formatDate(event.startAt);
  const timeText = `${formatTime(event.startAt)} – ${formatTime(event.endAt)}`;
  const PlaceIcon = event.mode === "online" ? Video : MapPin;
  const hasSeatInfo = typeof event.eventRemaining === "number";

  return (
    <header>
      <div className="relative isolate overflow-hidden bg-(--page-primary)">
        {/* The banner fills the top. Without one, the theme color does the same job. */}
        {event.bannerUrl && (
          <img src={event.bannerUrl} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        )}
        {/* A dark layer on top, so the white title is readable on any banner. */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/55 to-black/30" />

        <div className="mx-auto flex min-h-80 max-w-6xl flex-col justify-end px-4 pb-16 pt-16 sm:px-6 lg:px-8">
          {event.logoUrl && (
            <img
              src={event.logoUrl}
              alt=""
              className="mb-5 h-16 w-16 rounded-xl border border-white/40 bg-white object-contain p-1 shadow-lg"
            />
          )}

          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-white drop-shadow sm:text-5xl lg:text-6xl">
            {hero.heading}
          </h1>
          {hero.subheading && <p className="mt-4 max-w-2xl text-lg text-white/90 sm:text-xl">{hero.subheading}</p>}

          <a
            href="#register"
            className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-gray-900 shadow-lg transition hover:scale-[1.02] hover:shadow-xl"
          >
            <Ticket className="h-4 w-4 text-(--page-primary)" aria-hidden="true" />
            Register now
          </a>
        </div>
      </div>

      {/* The facts card floats over the bottom edge of the banner. */}
      <div className="relative z-10 mx-auto -mt-9 max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-5 rounded-2xl border border-gray-200 bg-white p-5 text-gray-800 shadow-xl sm:grid-cols-2 lg:grid-cols-4 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
          <Fact icon={CalendarDays} label="Date" value={dateText} />
          <Fact icon={Clock} label="Time" value={timeText} />
          <Fact icon={PlaceIcon} label="Where" value={getLocationText(event)} />
          {hasSeatInfo && <Fact icon={Ticket} label="Seats" value={seatsLeftText(event.eventRemaining)} />}
        </div>
      </div>
    </header>
  );
}

export default HeroSection;
