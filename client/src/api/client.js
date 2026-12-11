import axios from "axios";

export const apiClient = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 45000,
});

// expired session comes back as 401 or 403
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    // 401 on login and /auth/me is normal, skip it
    const isAuthEndpoint = url.startsWith("/auth/");
    if ((status === 401 || status === 403) && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error) {
  const serverMessage = error.response?.data?.error?.message;
  if (serverMessage) {
    return serverMessage;
  }

  if (!error.response) {
    return "Cannot reach the server. Please check your connection.";
  }

  return "Something went wrong. Please try again.";
}

export function getServerFieldErrors(error) {
  const fields = error.response?.data?.error?.fields;
  if (fields) {
    return fields;
  }
  return null;
}
