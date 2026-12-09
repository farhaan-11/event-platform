// Turns a Zod error into { fieldName: "message" } for showing under each input.
// The server's validate middleware and the client forms both use it.

// Zod can give many errors for one field (e.g. empty email is both "required"
// and "invalid"). We keep only the first one per field, so the user sees one message.
export function getFieldErrors(zodError) {
  const fields = {};

  for (const issue of zodError.issues) {
    const fieldName = issue.path.join(".");

    // We skip errors without a field name (e.g. the body is not an object).
    if (fieldName === "") {
      continue;
    }

    if (!fields[fieldName]) {
      fields[fieldName] = issue.message;
    }
  }

  return fields;
}
