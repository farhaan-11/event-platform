import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

// Wraps /login and /signup. A logged-in user has no reason to see them,
// so we send them to the page they wanted before login, or to the dashboard.
// This also handles the redirect right after a successful login or signup.
function GuestRoute() {
  const { organization } = useAuth();
  const location = useLocation();

  if (organization) {
    let redirectTo = "/dashboard";
    if (location.state && location.state.from) {
      redirectTo = location.state.from;
    }
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}

export default GuestRoute;
