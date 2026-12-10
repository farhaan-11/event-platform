import axios from "axios";

// One axios instance for the whole app.
// withCredentials: true sends the login cookie with every request.
// timeout: a request that never answers (server down, lost connection, cold start)
// would otherwise leave Save/Register buttons spinning forever. 45 seconds covers
// Render's ~50 s free-plan cold start without quitting on a slow upload.
export const apiClient = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 45000,
});

// If the cookie expires while the user is working, the next request comes back
// as 401 (or 403 for a deactivated org). We let AuthContext hook into this with
// setUnauthorizedHandler, so the whole app can clear its state and redirect to
// /login — without each page having to handle it on its own.
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    // /auth/me returns 401 when nobody is logged in (that is the initial check),
    // and /auth/login returns 401 on wrong credentials — neither should log the
    // user out. We skip the whole /auth prefix to keep this simple.
    const isAuthEndpoint = url.startsWith("/auth/");
    if ((status === 401 || status === 403) && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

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
