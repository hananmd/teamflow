import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  FolderKanban,
  BarChart3,
  Search,
  Clock,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { getInitials } from '../utils/dashboardUtils';

const navItems = [
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/reports', label: 'Overdue Reports', icon: BarChart3 },
];

export default function Sidebar({ isOpen, onClose, user = null }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchValue = location.pathname === '/projects' ? searchParams.get('q') || '' : '';

  function handleSearchChange(event) {
    const value = event.target.value;
    if (location.pathname !== '/projects') {
      const target = value.trim()
        ? `/projects?q=${encodeURIComponent(value)}`
        : '/projects';
      navigate(target);
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    if (value) {
      nextParams.set('q', value);
    } else {
      nextParams.delete('q');
    }
    setSearchParams(nextParams, { replace: true });
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col justify-between bg-[#53389E] text-white shadow-xl transition-transform duration-200 ease-in-out md:sticky md:top-0 md:z-auto md:h-screen md:translate-x-0 md:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-5 p-4">
          <div className="flex items-center justify-between px-1 pt-1">
            <Link
              to="/projects"
              onClick={onClose}
              className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
            >
              <img
                src="/images/teamflow-logo.png"
                alt=""
                aria-hidden="true"
                className="h-9 w-9 shrink-0 rounded-xl bg-white object-cover object-center shadow-xs"
              />
              <span className="text-lg font-bold tracking-tight">TeamFlow</span>
            </Link>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-purple-200 transition-colors hover:bg-white/10 hover:text-white md:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-purple-200/80"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchValue}
              onChange={handleSearchChange}
              placeholder="Search projects..."
              aria-label="Search projects"
              className="w-full rounded-xl border border-white/15 bg-white/10 py-2 pr-3 pl-9 text-sm text-white placeholder:text-purple-200/75 transition-colors focus:border-white/40 focus:bg-white/15 focus:outline-none"
            />
          </div>

          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-purple-200/70 uppercase">
              Workspace
            </p>
            <nav className="space-y-1">
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-150 ${
                      isActive
                        ? 'bg-white/15 font-semibold text-white shadow-xs'
                        : 'font-medium text-purple-100/85 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="rounded-xl border border-white/10 bg-white/10 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Clock className="h-4 w-4 text-purple-200" />
              <span>Track team deadlines</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-purple-100/80">
              Monitor overdue tasks across projects and balance workload before sprints slip.
            </p>
            <Link
              to="/reports"
              onClick={onClose}
              className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-white underline-offset-4 hover:underline"
            >
              <span>Check deadlines</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {user && (
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 md:hidden">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-semibold text-white">
                {getInitials(user.name, user.email)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {user.name || user.email}
                </p>
                {user.name && (
                  <p className="truncate text-[11px] text-purple-200/80">{user.email}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
