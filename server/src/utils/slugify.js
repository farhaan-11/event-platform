// Turns an event name into the text used in its public link.
// Example: "TechFest 2026: Pune!" → "techfest-2026-pune"
// The event service adds -2, -3 … when a slug is already taken.

const MAX_SLUG_LENGTH = 60;

export function slugify(name) {
  // We turn letters like "é" into plain "e" first, so "Café" becomes "cafe", not "caf".
  const plainText = name.normalize("NFD").replace(/[̀-ͯ]/g, "");

  let slug = plainText.toLowerCase();

  // Every group of other characters (spaces, ":", "!" …) becomes one "-".
  slug = slug.replace(/[^a-z0-9]+/g, "-");

  slug = slug.slice(0, MAX_SLUG_LENGTH);

  // We remove "-" at the start and end, e.g. "-techfest-" → "techfest".
  slug = slug.replace(/^-+|-+$/g, "");

  // A name with no a-z or 0-9 at all (e.g. only Hindi letters) gives an empty slug.
  if (slug === "") {
    return "event";
  }

  return slug;
}
