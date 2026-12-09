import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { router } from "./router.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import "./index.css";

// We mount the whole React app inside <div id="root"> from index.html.
const rootElement = document.getElementById("root");

createRoot(rootElement).render(
  <StrictMode>
    {/* AuthProvider is outside the router, so every page can use useAuth(). */}
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>
);
