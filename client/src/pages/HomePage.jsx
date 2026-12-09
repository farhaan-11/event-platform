import { useEffect, useState } from "react";
import { APP_NAME } from "@app/shared";
import { apiClient, getErrorMessage } from "../api/client.js";
import Spinner from "../components/ui/Spinner.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";

// A placeholder home page. It also proves the client can reach the server
// through the Vite proxy. Real pages replace it in C2.
function HomePage() {
  const [health, setHealth] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadHealth() {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await apiClient.get("/health");
      setHealth(response.data.data);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  // We check the server once when the page opens.
  useEffect(() => {
    loadHealth();
  }, []);

  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="mb-6 text-3xl font-bold text-gray-800">{APP_NAME}</h1>

      {isLoading && <Spinner />}

      {!isLoading && errorMessage && (
        <ErrorMessage message={errorMessage} onRetry={loadHealth} />
      )}

      {!isLoading && !errorMessage && health && (
        <div className="rounded-md border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          <p>Server: {health.status}</p>
          <p>Database: {health.database}</p>
        </div>
      )}
    </main>
  );
}

export default HomePage;
