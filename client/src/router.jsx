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

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/dashboard" replace /> },

  {
    element: <GuestRoute />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/signup", element: <SignupPage /> },
    ],
  },

  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/dashboard", element: <DashboardPage /> },
          { path: "/events/new", element: <EventSetupPage /> },
          { path: "/events/:id/setup", element: <EventSetupPage /> },
          { path: "/events/:id/manage", element: <ManageEventPage /> },
        ],
      },
      { path: "/events/:id/preview", element: <EventPreviewPage /> },
    ],
  },

  { path: "/event/:slug", element: <PublicEventPage /> },
  { path: "/event/:slug/confirmed/:code", element: <ConfirmationPage /> },

  { path: "*", element: <NotFoundPage /> },
]);
