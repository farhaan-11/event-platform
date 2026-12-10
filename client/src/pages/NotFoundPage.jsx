import { Link } from "react-router";
import { Compass } from "lucide-react";
import Button from "../components/ui/Button.jsx";

// Shown for any URL that no route matches.
function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-violet-50/40 p-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-6 bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-clip-text text-7xl font-extrabold text-transparent">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">The page you are looking for does not exist or was moved.</p>
      <Button as={Link} to="/" variant="gradient" className="mt-6">
        Go to home
      </Button>
    </main>
  );
}

export default NotFoundPage;
