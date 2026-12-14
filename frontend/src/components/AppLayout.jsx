import { useContext, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function AppLayout({ user = undefined, onLogout = undefined }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const authContext = useContext(AuthContext);

  const resolvedUser =
    user !== undefined
      ? user
      : authContext?.profile ||
        (authContext?.firebaseUser
          ? {
              name: authContext.firebaseUser.displayName || '',
              email: authContext.firebaseUser.email || '',
            }
          : null);

  const resolvedLogout = onLogout !== undefined ? onLogout : authContext?.logout || null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        onMenuToggle={() => setSidebarOpen((prev) => !prev)}
        user={resolvedUser}
        onLogout={resolvedLogout}
      />
      <div className="flex min-h-[calc(100vh-4rem)]">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
