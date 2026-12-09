import axios from "axios";

// One axios instance for the whole app.
// withCredentials: true sends the login cookie with every request.
export const apiClient = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

// We turn any axios error into one message we can show on screen.
export function getErrorMessage(error) {
  const serverMessage = error.response?.data?.error?.message;
  if (serverMessage) {
    return serverMessage;
  }

  // No response at all means the server could not be reached.
  if (!error.response) {
    return "Cannot reach the server. Please check your connection.";
  }

  return "Something went wrong. Please try again.";
}

// The server's form errors, e.g. { email: "An account with this email already exists" }.
// Returns null if the error has no field errors.
export function getServerFieldErrors(error) {
  const fields = error.response?.data?.error?.fields;
  if (fields) {
    return fields;
  }
  return null;
}
