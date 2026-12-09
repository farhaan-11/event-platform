import { createBrowserRouter, Navigate } from "react-router";
import GuestRoute from "./components/GuestRoute.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

// Every page of the app is listed here: URL path → page component.
// A route without a path (GuestRoute, ProtectedRoute) only wraps its children.
export const router = createBrowserRouter([
  // "/" has no page of its own. ProtectedRoute sends logged-out users on to /login.
  { path: "/", element: <Navigate to="/dashboard" replace /> },

  // Only for logged-out users.
  {
    element: <GuestRoute />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/signup", element: <SignupPage /> },
    ],
  },

  // Only for logged-in organizations.
  {
    element: <ProtectedRoute />,
    children: [{ path: "/dashboard", element: <DashboardPage /> }],
  },

  { path: "*", element: <NotFoundPage /> },
]);
