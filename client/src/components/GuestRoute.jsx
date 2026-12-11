import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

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
