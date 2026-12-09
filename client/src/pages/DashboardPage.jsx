import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api/client.js";
import Button from "../components/ui/Button.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";

// A simple first dashboard: who is logged in + logout.
// Stats and the event list come in the events chunk.
function DashboardPage() {
  const { organization, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setIsLoggingOut(true);
    setLogoutError("");

    try {
      // On success ProtectedRoute sees no organization and moves us to /login.
      await logout();
    } catch (error) {
      // If logout fails the cookie is still there, so we must not pretend it worked.
      setLogoutError(getErrorMessage(error));
      setIsLoggingOut(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl p-8">
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {organization.logoUrl && (
            <img
              src={organization.logoUrl}
              alt={`${organization.name} logo`}
              className="h-12 w-12 rounded-md border object-cover"
            />
          )}
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{organization.name}</h1>
            <p className="text-sm text-gray-500">{organization.email}</p>
          </div>
        </div>
        <Button variant="secondary" isLoading={isLoggingOut} onClick={handleLogout}>
          Log out
        </Button>
      </header>

      {logoutError && <ErrorMessage message={logoutError} />}

      <p className="text-gray-600">Welcome! Your events will show here.</p>
    </main>
  );
}

export default DashboardPage;
