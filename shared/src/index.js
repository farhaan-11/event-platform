// Everything the client and the server import from "@app/shared".
// More Zod schemas and validateAnswers get added here in later chunks.

export const APP_NAME = "Event Platform";

export * from "./constants.js";
export * from "./schemas/common.js";
export * from "./schemas/auth.js";
export * from "./schemas/event.js";
export * from "./schemas/landingPage.js";
export * from "./getFieldErrors.js";
