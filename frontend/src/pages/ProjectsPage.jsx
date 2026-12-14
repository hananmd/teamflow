import { useCallback, useEffect, useState } from 'react';
import { FolderPlus, Loader2, AlertCircle, RefreshCw, FolderKanban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deleteProject, getProjects } from '../services/projectService';
import ProjectCard from '../components/ProjectCard';
import CreateProjectModal from '../components/CreateProjectModal';
import ProjectMembersModal from '../components/ProjectMembersModal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ProjectsPage() {
  const { profile, firebaseUser } = useAuth();
  const displayName = profile?.name || firebaseUser?.displayName || firebaseUser?.email || 'there';

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [membersProject, setMembersProject] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProjects = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await getProjects(signal);
      setProjects(data);
    } catch (err) {
      if (err.name === 'AbortError') {
        return;
      }
      setError(err.message || 'Failed to load projects.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchProjects(controller.signal);
    return () => controller.abort();
  }, [fetchProjects]);

  function handleProjectCreated(created) {
    setProjects((prev) => [created, ...prev]);
    setCreateOpen(false);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    try {
      await deleteProject(deleteTarget.id);
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || 'Failed to delete project.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {displayName}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your projects, collaborate with members, and organize team tasks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <FolderPlus className="h-4 w-4" />
          <span>Create Project</span>
        </button>
      </div>

      {loading && (
        <div
          role="status"
          className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16 text-sm text-slate-600"
        >
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
          <span>Loading your projects...</span>
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="text-sm font-semibold text-red-900">Could not load projects</p>
              <p className="mt-0.5 text-sm text-red-700">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchProjects()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !error && projects.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <FolderKanban className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            You don&apos;t have any projects yet.
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create your first project to organize tasks and invite team members.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <FolderPlus className="h-4 w-4" />
            <span>Create Project</span>
          </button>
        </div>
      )}

      {!loading && !error && projects.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onManageMembers={(p) => setMembersProject(p)}
              onRequestDelete={(p) => setDeleteTarget(p)}
            />
          ))}
        </div>
      )}

      <CreateProjectModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleProjectCreated}
      />

      <ProjectMembersModal
        projectId={membersProject?.id || null}
        isOpen={Boolean(membersProject)}
        onClose={() => setMembersProject(null)}
        onMembersChanged={() => fetchProjects()}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete project?"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? All tasks and memberships in this project will be permanently removed.`
            : ''
        }
        confirmLabel="Delete Project"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
