import { createBrowserRouter } from "react-router";
import HomePage from "./pages/HomePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

// Every page of the app is listed here: URL path → page component.
// Login, dashboard and event pages get added from C2 onwards.
export const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  { path: "*", element: <NotFoundPage /> },
]);
