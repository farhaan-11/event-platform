
const IST_TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET = "+05:30";

export function joinDateAndTime(date, time) {
  if (!date || !time) {
    return "";
  }

  // +05:30 written by hand, browser time zone is never used
  const istDateTime = new Date(`${date}T${time}:00${IST_OFFSET}`);
  if (Number.isNaN(istDateTime.getTime())) {
    return "";
  }

  return istDateTime.toISOString();
}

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

  const partValues = {};
  for (const part of parts) {
    partValues[part.type] = part.value;
  }

  return {
    date: `${partValues.year}-${partValues.month}-${partValues.day}`,
    time: `${partValues.hour}:${partValues.minute}`,
  };
}

export function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString("en-IN", {
    timeZone: IST_TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(isoDate) {
  return new Date(isoDate).toLocaleTimeString("en-IN", {
    timeZone: IST_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  });
}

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

export function getTodayDate() {
  return splitDateTime(new Date().toISOString()).date;
}
