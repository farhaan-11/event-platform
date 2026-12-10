import { CalendarDays, ClipboardList, LayoutTemplate, Users } from "lucide-react";

const benefits = [
  { icon: LayoutTemplate, title: "Event page without code", text: "Build a landing page with sections, images and your colors." },
  { icon: ClipboardList, title: "Your own registration form", text: "Ask exactly what you need, with tickets and seat limits." },
  { icon: Users, title: "Manage every participant", text: "Search, filter and export your registrations to CSV." },
];

// The coloured panel on the left of the login and signup pages. It only shows on wide screens.
function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
      {/* Two soft circles, only for decoration. */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-white/10" />

      <div className="relative flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
          <CalendarDays className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-lg font-semibold">Event Platform</span>
      </div>

      <div className="relative">
        <h2 className="max-w-md text-4xl font-semibold leading-tight tracking-tight">
          Run your events without writing code.
        </h2>
        <ul className="mt-10 space-y-6">
          {benefits.map((benefit) => (
            <li key={benefit.title} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
                <benefit.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium">{benefit.title}</p>
                <p className="text-sm text-white/80">{benefit.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* A small sample card, so the panel shows what the product makes. */}
      <div className="relative max-w-sm rounded-2xl bg-white/15 p-5 backdrop-blur">
        <p className="text-sm text-white/80">Sample event</p>
        <p className="mt-1 font-semibold">Tech Fest 2027</p>
        <div className="mt-3 h-2 rounded-full bg-white/25">
          <div className="h-2 w-3/4 rounded-full bg-white" />
        </div>
        <p className="mt-2 text-xs text-white/80">120 of 160 seats registered</p>
      </div>
    </aside>
  );
}

// The page around the login and signup forms: brand panel on the left, the form on the right.
// formWidthClass sets how wide the form card may grow, e.g. "max-w-sm" or "max-w-2xl".
function AuthLayout({ title, subtitle, formWidthClass = "max-w-sm", children, footer }) {
  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">
      <BrandPanel />

      <section
        className="relative flex items-center justify-center bg-slate-50 px-4 py-10 sm:px-10"
        style={{ backgroundImage: "radial-gradient(circle, #cbd5e1 1px, transparent 1px)", backgroundSize: "22px 22px" }}
      >
        <div className={`relative w-full ${formWidthClass} rounded-2xl bg-white p-6 shadow-xl shadow-slate-300/40 ring-1 ring-slate-200 sm:p-9`}>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold text-slate-900 lg:hidden">Event Platform</span>
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}

          <div className="mt-6">{children}</div>

          {footer && (
            <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">{footer}</p>
          )}
        </div>
      </section>
    </main>
  );
}

export default AuthLayout;
