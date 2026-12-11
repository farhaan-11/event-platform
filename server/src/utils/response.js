
export function sendSuccess(res, data, statusCode = 200) {
  res.status(statusCode).json({ success: true, data: data });
}

export function sendError(res, statusCode, message, fields) {
  const error = { message: message };

  if (fields) {
    error.fields = fields;
  }

  res.status(statusCode).json({ success: false, error: error });
}
