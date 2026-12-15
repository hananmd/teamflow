import { Menu, LogOut } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { getInitials } from '../utils/dashboardUtils';

function getPageHeaderTitle(pathname) {
  if (pathname.startsWith('/reports')) {
    return { section: 'Analytics', title: 'Overdue Reports' };
  }
  if (pathname === '/projects' || pathname === '/projects/') {
    return { section: 'Dashboard', title: 'Projects Overview' };
  }
  if (/^\/projects\/[^/]+/.test(pathname)) {
    return { section: 'Projects', title: 'Project Board' };
  }
  return { section: 'TeamFlow', title: 'Not Found' };
}

export default function Navbar({ onMenuToggle, user = null, onLogout = null }) {
  const location = useLocation();
  const { section, title } = getPageHeaderTitle(location.pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm">
          <span className="hidden font-medium text-slate-400 sm:inline">{section}</span>
          <span className="hidden text-slate-300 sm:inline">/</span>
          <span className="font-semibold text-slate-800">{title}</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {user ? (
          <>
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700 ring-1 ring-violet-200/80"
                aria-hidden="true"
              >
                {getInitials(user.name, user.email)}
              </span>
              <div className="hidden text-left sm:block">
                <p className="text-sm leading-tight font-medium text-slate-800">
                  {user.name || user.email}
                </p>
                {user.name && <p className="text-xs text-slate-500">{user.email}</p>}
              </div>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-purple-200 hover:bg-purple-50 hover:text-purple-700"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            )}
          </>
        ) : (
          <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">
            Workspace Ready
          </span>
        )}
      </div>
    </header>
  );
}
