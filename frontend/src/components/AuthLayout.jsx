import { Link } from 'react-router-dom';

const DEFAULT_IMAGE_SRC =
  import.meta.env.VITE_AUTH_IMAGE_URL ||
  encodeURI('/images/Collaborative Team Productivity Workspace.png');

/**
 * Seamless full-bleed authentication layout:
 * - Desktop: Full-screen illustration on the left fading naturally into white on the right,
 *   with the Login / Register card positioned on the right without a hard vertical seam.
 * - Mobile: Compact illustration banner above the auth card.
 */
export default function AuthLayout({
  activeTab,
  title,
  subtitle,
  imageSrc = DEFAULT_IMAGE_SRC,
  children,
}) {
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-white">
      {/* Desktop full-bleed background image (left illustration + faded white right side) */}
      <img
        src={imageSrc}
        alt="Team collaborating around a laptop and Kanban task board"
        className="pointer-events-none hidden select-none lg:absolute lg:inset-0 lg:block lg:h-full lg:w-full lg:object-cover lg:object-left"
      />

      {/* Soft bottom-left gradient for caption legibility on desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:absolute lg:inset-x-0 lg:bottom-0 lg:block lg:h-44 lg:bg-gradient-to-t lg:from-slate-950/60 lg:via-slate-950/20 lg:to-transparent"
      />

      {/* Mobile top banner */}
      <div className="relative h-56 w-full overflow-hidden bg-indigo-50 sm:h-72 lg:hidden">
        <img
          src={imageSrc}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-left"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white" />
        <div className="absolute left-5 top-5 inline-flex items-center gap-2.5 rounded-full border border-slate-900/10 bg-white/85 px-3.5 py-1.5 shadow-sm backdrop-blur-md">
          <img
            src="/images/teamflow-logo.png"
            alt=""
            aria-hidden="true"
            className="h-6 w-6 shrink-0 rounded-md bg-white object-cover object-center"
          />
          <span className="text-sm font-semibold tracking-tight text-slate-900">TeamFlow</span>
        </div>
      </div>

      {/* Desktop left-side brand badge and caption */}
      <div className="pointer-events-none hidden lg:absolute lg:inset-y-0 lg:left-0 lg:z-10 lg:flex lg:max-w-lg lg:flex-col lg:justify-between lg:p-10">
        <div>
          <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-900/10 bg-white/85 px-3.5 py-1.5 shadow-sm backdrop-blur-md">
            <img
              src="/images/teamflow-logo.png"
              alt=""
              aria-hidden="true"
              className="h-6 w-6 shrink-0 rounded-md bg-white object-cover object-center"
            />
            <span className="text-sm font-semibold tracking-tight text-slate-900">TeamFlow</span>
          </div>
        </div>

        <div>
          <p className="text-lg font-semibold leading-snug text-white">
            Plan sprints, track tasks, and keep your team aligned in one workspace.
          </p>
          <p className="mt-1.5 text-sm text-slate-200">
            Real-time project boards, role-based collaboration, and instant progress reports.
          </p>
        </div>
      </div>

      {/* Right Side: Login & Registration Tab Card */}
      <main className="relative z-10 flex items-center justify-center px-4 pb-10 pt-2 sm:px-8 lg:min-h-screen lg:justify-end lg:px-16 lg:py-10 xl:px-24">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white/95 p-7 shadow-lg shadow-slate-900/5 backdrop-blur-sm sm:p-8">
          {/* Login / Register Tabs */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
          >
            <Link
              to="/login"
              role="tab"
              aria-selected={activeTab === 'login'}
              className={`rounded-lg px-3 py-2 text-center text-sm font-semibold transition-all ${
                activeTab === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Login
            </Link>
            <Link
              to="/register"
              role="tab"
              aria-selected={activeTab === 'register'}
              className={`rounded-lg px-3 py-2 text-center text-sm font-semibold transition-all ${
                activeTab === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </Link>
          </div>

          <h1 className="mt-6 text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>

          {children}
        </div>
      </main>
    </div>
  );
}
