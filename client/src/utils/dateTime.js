// The form shows one date and two times. The API wants full date-times (ISO strings).
// The browser reads and shows these in the user's own time zone (IST for us).

// "2026-12-20" + "10:00" → "2026-12-20T04:30:00.000Z" (10:00 in India).
// Returns "" if the date or time is empty or broken, so Zod shows "Enter a valid ... date and time".
export function joinDateAndTime(date, time) {
  if (!date || !time) {
    return "";
  }

  const localDateTime = new Date(`${date}T${time}`);
  if (Number.isNaN(localDateTime.getTime())) {
    return "";
  }

  return localDateTime.toISOString();
}

// Adds a 0 in front of one-digit numbers: 5 → "05".
function twoDigits(number) {
  return String(number).padStart(2, "0");
}

// "2026-12-20T04:30:00.000Z" → { date: "2026-12-20", time: "10:00" } (in the user's time zone).
export function splitDateTime(isoDate) {
  const dateTime = new Date(isoDate);

  const year = dateTime.getFullYear();
  const month = twoDigits(dateTime.getMonth() + 1);
  const day = twoDigits(dateTime.getDate());
  const hours = twoDigits(dateTime.getHours());
  const minutes = twoDigits(dateTime.getMinutes());

  return {
    date: `${year}-${month}-${day}`,
    time: `${hours}:${minutes}`,
  };
}
