// Every API response uses one of these two shapes (CLAUDE.md §5).

export function sendSuccess(res, data, statusCode = 200) {
  res.status(statusCode).json({ success: true, data: data });
}

export function sendError(res, statusCode, message, fields) {
  const error = { message: message };

  // We add fields only when there are form errors to show.
  if (fields) {
    error.fields = fields;
  }

  res.status(statusCode).json({ success: false, error: error });
}
