import { FolderPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProjectsPage() {
  const { profile, firebaseUser } = useAuth();
  const displayName = profile?.name || firebaseUser?.displayName || firebaseUser?.email || 'there';

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {displayName}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your projects, assign tasks, and keep track of upcoming work.
          </p>
        </div>

        <button
          type="button"
          disabled
          title="Project creation will be enabled in Phase 3"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white opacity-70"
        >
          <FolderPlus className="h-4 w-4" />
          <span>Create Project</span>
        </button>
      </div>

      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-base font-medium text-slate-800">
          You don&apos;t have any projects yet.
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Project creation and member management will be wired in Phase 3.
        </p>
      </div>
    </section>
  );
}
