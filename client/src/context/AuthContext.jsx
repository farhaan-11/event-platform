// Keeps the logged-in organization for the whole app.
// Any page can read it with: const { organization, login, logout } = useAuth();

import { createContext, useContext, useEffect, useState } from "react";
import { apiClient, getErrorMessage, setUnauthorizedHandler } from "../api/client.js";
import Spinner from "../components/ui/Spinner.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";

const AuthContext = createContext(null);

// 401 = no or bad cookie, 403 = account deactivated. Both mean "not logged in".
function isLoggedOutError(error) {
  const status = error.response?.status;
  return status === 401 || status === 403;
}

export function AuthProvider({ children }) {
  // null means nobody is logged in.
  const [organization, setOrganization] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [authCheckError, setAuthCheckError] = useState("");

  // React forgets everything on a page refresh, but the cookie stays.
  // So we ask the server who is logged in.
  async function checkAuth() {
    setIsCheckingAuth(true);
    setAuthCheckError("");

    try {
      const response = await apiClient.get("/auth/me");
      setOrganization(response.data.data.org);
    } catch (error) {
      if (isLoggedOutError(error)) {
        setOrganization(null);
      } else {
        // Server down is not the same as logged out, so we show an error with "Try again".
        setAuthCheckError(getErrorMessage(error));
      }
    } finally {
      setIsCheckingAuth(false);
    }
  }

  // We check once when the app opens.
  useEffect(() => {
    checkAuth();
  }, []);

  // If any API call comes back as 401 or 403 later (the cookie expired, or the
  // org was deactivated), we clear the logged-in state. ProtectedRoute then
  // sends the user to /login on the next render.
  useEffect(() => {
    setUnauthorizedHandler(() => setOrganization(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  // login, signup and logout throw on failure, so the page can show the error.
  async function login(email, password) {
    const response = await apiClient.post("/auth/login", { email, password });
    setOrganization(response.data.data.org);
  }

  async function signup(signupData) {
    const response = await apiClient.post("/auth/signup", signupData);
    setOrganization(response.data.data.org);
  }

  async function logout() {
    await apiClient.post("/auth/logout");
    setOrganization(null);
  }

  // We wait for the first check, so a logged-in user never sees the login page flash.
  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center text-indigo-600">
        <Spinner />
      </div>
    );
  }

  if (authCheckError) {
    return (
      <main className="mx-auto max-w-md p-8">
        <ErrorMessage message={authCheckError} onRetry={checkAuth} />
      </main>
    );
  }

  const value = { organization, login, signup, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);

  // We fail loudly if a page uses useAuth outside AuthProvider.
  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return value;
}
