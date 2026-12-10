import { createBrowserRouter, Navigate } from "react-router";
import GuestRoute from "./components/GuestRoute.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AppLayout from "./components/AppLayout.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import EventSetupPage from "./pages/EventSetupPage.jsx";
import ManageEventPage from "./pages/ManageEventPage.jsx";
import EventPreviewPage from "./pages/EventPreviewPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import PublicEventPage from "./pages/PublicEventPage.jsx";
import ConfirmationPage from "./pages/ConfirmationPage.jsx";

// Every page of the app is listed here: URL path → page component.
// A route without a path (GuestRoute, ProtectedRoute, AppLayout) only wraps its children.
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
    children: [
      // The pages with the menu on the left.
      {
        element: <AppLayout />,
        children: [
          { path: "/dashboard", element: <DashboardPage /> },
          // One page for both: no id = new event, with id = edit a saved event.
          { path: "/events/new", element: <EventSetupPage /> },
          { path: "/events/:id/setup", element: <EventSetupPage /> },
          // Stats + participants of one event (PDF M9).
          { path: "/events/:id/manage", element: <ManageEventPage /> },
        ],
      },
      // The event page as visitors see it, also for a draft (PDF M4 preview). No menu, like the real page.
      { path: "/events/:id/preview", element: <EventPreviewPage /> },
    ],
  },

  // Public: anyone can open these, logged in or not (PDF M7).
  { path: "/event/:slug", element: <PublicEventPage /> },
  { path: "/event/:slug/confirmed/:code", element: <ConfirmationPage /> },

  { path: "*", element: <NotFoundPage /> },
]);
