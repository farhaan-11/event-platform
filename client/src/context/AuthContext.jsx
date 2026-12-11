
import { createContext, useContext, useEffect, useState } from "react";
import { apiClient, getErrorMessage, setUnauthorizedHandler } from "../api/client.js";
import Spinner from "../components/ui/Spinner.jsx";

const AuthContext = createContext(null);

function isLoggedOutError(error) {
  const status = error.response?.status;
  return status === 401 || status === 403;
}

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [authCheckError, setAuthCheckError] = useState("");

  // refresh clears state but the cookie stays, so ask the server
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
        // server down is not the same as logged out
        setOrganization(null);
        setAuthCheckError(getErrorMessage(error));
      }
    } finally {
      setIsCheckingAuth(false);
    }
  }

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setOrganization(null));
    return () => setUnauthorizedHandler(null);
  }, []);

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

  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return value;
}
