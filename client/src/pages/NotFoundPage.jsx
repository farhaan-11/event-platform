import { Link } from "react-router";
import EmptyState from "../components/ui/EmptyState.jsx";

// Shown for any URL that no route matches.
function NotFoundPage() {
  const homeLink = (
    <Link to="/" className="text-sm font-medium text-indigo-600 hover:underline">
      Go to home
    </Link>
  );

  return (
    <main className="mx-auto max-w-md p-8">
      <EmptyState
        title="Page not found"
        message="The page you are looking for does not exist."
        action={homeLink}
      />
    </main>
  );
}

export default NotFoundPage;
