// An error we throw on purpose, with the status code the client should get.
// Example: throw new AppError(404, "Event not found");
export class AppError extends Error {
  constructor(statusCode, message, fields) {
    super(message);
    this.statusCode = statusCode;
    // fields is optional: { fieldName: "message" } for form errors.
    this.fields = fields;
  }
}
