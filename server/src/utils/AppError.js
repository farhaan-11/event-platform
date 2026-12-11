
export class AppError extends Error {
  constructor(statusCode, message, fields) {
    super(message);
    this.statusCode = statusCode;
    // fields is optional: { fieldName: "message" } for form errors.
    this.fields = fields;
  }
}
