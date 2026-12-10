// The form shows one date and two times. The API wants full date-times (ISO strings).
// We always read and show times in IST (India), the same zone the server uses in
// emails and CSV, so a visitor or organizer with another computer time zone sees the same time.

const IST_TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET = "+05:30";

// "2026-12-20" + "10:00" → "2026-12-20T04:30:00.000Z" (10:00 in India).
// Returns "" if the date or time is empty or broken, so Zod shows "Enter a valid ... date and time".
export function joinDateAndTime(date, time) {
  if (!date || !time) {
    return "";
  }

  // We write the +05:30 offset ourselves, so the browser time zone is never used.
  const istDateTime = new Date(`${date}T${time}:00${IST_OFFSET}`);
  if (Number.isNaN(istDateTime.getTime())) {
    return "";
  }

  return istDateTime.toISOString();
}

// "2026-12-20T04:30:00.000Z" → { date: "2026-12-20", time: "10:00" } (in IST).
export function splitDateTime(isoDate) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(isoDate));

  // We turn the list of parts into a simple lookup: { year: "2026", month: "12", ... }.
  const partValues = {};
  for (const part of parts) {
    partValues[part.type] = part.value;
  }

  return {
    date: `${partValues.year}-${partValues.month}-${partValues.day}`,
    time: `${partValues.hour}:${partValues.minute}`,
  };
}

// "2027-01-10T04:30:00.000Z" → "Sun, 10 Jan 2027" (in IST).
export function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString("en-IN", {
    timeZone: IST_TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// "2027-01-10T04:30:00.000Z" → "10:00 am" (in IST).
export function formatTime(isoDate) {
  return new Date(isoDate).toLocaleTimeString("en-IN", {
    timeZone: IST_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  });
}

// "2026-12-20T04:30:00.000Z" → "20 Dec 2026, 10:00 am" (in IST).
export function formatDateTime(isoDate) {
  return new Date(isoDate).toLocaleString("en-IN", {
    timeZone: IST_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// Today's date in IST as "2026-12-20", for the min value of date inputs.
export function getTodayDate() {
  return splitDateTime(new Date().toISOString()).date;
}
