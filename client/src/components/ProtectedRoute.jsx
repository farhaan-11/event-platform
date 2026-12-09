import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

// Wraps the organization's pages (dashboard, events …).
// Not logged in → we send the user to /login and remember where they wanted to go.
// This only hides pages; the real protection is requireAuth on the server.
function ProtectedRoute() {
  const { organization } = useAuth();
  const location = useLocation();

  if (!organization) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // Outlet shows the child page that matched the URL.
  return <Outlet />;
}

export default ProtectedRoute;
