
export function getFieldErrors(zodError) {
  const fields = {};

  for (const issue of zodError.issues) {
    const fieldName = issue.path.join(".");

    if (fieldName === "") {
      continue;
    }

    if (!fields[fieldName]) {
      fields[fieldName] = issue.message;
    }
  }

  return fields;
}
