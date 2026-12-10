import { useState } from "react";
import { NavLink, Outlet } from "react-router";
import { CalendarDays, CalendarPlus, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api/client.js";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/events/new", label: "Create event", icon: CalendarPlus },
];

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30">
        <CalendarDays className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="text-base font-semibold text-slate-900">Event Platform</span>
    </div>
  );
}

// The links of the menu. NavLink knows the current page, so the active link gets the blue style.
function NavLinks({ onNavigate }) {
  return (
    <nav className="space-y-1">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`
          }
        >
          <item.icon className="h-4 w-4" aria-hidden="true" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

// The round picture of the organization: its logo, or the first letter of its name.
function OrgAvatar({ organization }) {
  if (organization.logoUrl) {
    return (
      <img
        src={organization.logoUrl}
        alt={`${organization.name} logo`}
        className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
      />
    );
  }

  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
      {organization.name.charAt(0).toUpperCase()}
    </span>
  );
}

// The organization's name, email and the Log out button, at the bottom of the menu.
function AccountBox() {
  const { organization, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setIsLoggingOut(true);
    setLogoutError("");

    try {
      // On success ProtectedRoute sees no organization and moves us to /login.
      await logout();
    } catch (error) {
      // If logout fails the cookie is still there, so we must not pretend it worked.
      setLogoutError(getErrorMessage(error));
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-3">
        <OrgAvatar organization={organization} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{organization.name}</p>
          <p className="truncate text-xs text-slate-500">{organization.email}</p>
        </div>
      </div>
      {logoutError && <p className="mt-2 text-xs text-red-600">{logoutError}</p>}
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoggingOut}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        {isLoggingOut ? "Logging out…" : "Log out"}
      </button>
    </div>
  );
}

// The frame around every organizer page: a menu on the left (a top bar on a phone) and the page next to it.
function AppLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-screen">
      {/* Wide screens: a fixed menu on the left. */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-slate-200 bg-white p-5 lg:flex">
        <div className="space-y-8">
          <BrandMark />
          <NavLinks />
        </div>
        <AccountBox />
      </aside>

      {/* Phones and tablets: a top bar with a button that opens the same menu. */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <BrandMark />
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {isMenuOpen && (
          <div className="space-y-4 border-t border-slate-100 p-4">
            <NavLinks onNavigate={() => setIsMenuOpen(false)} />
            <AccountBox />
          </div>
        )}
      </header>

      <div className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
          {/* Outlet shows the page that matched the URL. */}
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default AppLayout;
