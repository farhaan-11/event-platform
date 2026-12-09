// Everything the client and the server import from "@app/shared".
// More Zod schemas get added here in later chunks.

export const APP_NAME = "Event Platform";

export * from "./constants.js";
export * from "./schemas/common.js";
export * from "./schemas/auth.js";
export * from "./schemas/event.js";
export * from "./schemas/landingPage.js";
export * from "./schemas/formFields.js";
export * from "./schemas/tickets.js";
export * from "./schemas/registration.js";
export * from "./validateAnswers.js";
export * from "./getFieldErrors.js";
