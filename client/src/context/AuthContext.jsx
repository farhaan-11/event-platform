// Keeps the logged-in organization for the whole app.
// Any page can read it with: const { organization, login, logout } = useAuth();

import { createContext, useContext, useEffect, useState } from "react";
import { apiClient, getErrorMessage, setUnauthorizedHandler } from "../api/client.js";
import Spinner from "../components/ui/Spinner.jsx";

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
        // A down or cold-starting server is not the same as logged out. We keep
        // organization=null so the login and signup pages can still open — a
        // ProtectedRoute pushes the user to /login, and that form itself will
        // say what went wrong when the user tries to log in. We also keep the
        // error for a small banner above protected pages.
        setOrganization(null);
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
  // The small text helps the visitor on a Render cold start, where the first request can take ~50 s.
  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-indigo-600">
        <Spinner />
        <p className="text-sm text-slate-500">Loading your workspace…</p>
      </div>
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
