
const MAX_SLUG_LENGTH = 60;

export function slugify(name) {
  const plainText = name.normalize("NFD").replace(/[̀-ͯ]/g, "");

  let slug = plainText.toLowerCase();

  slug = slug.replace(/[^a-z0-9]+/g, "-");

  slug = slug.slice(0, MAX_SLUG_LENGTH);

  slug = slug.replace(/^-+|-+$/g, "");

  if (slug === "") {
    return "event";
  }

  return slug;
}
