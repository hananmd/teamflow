import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Users, Loader2, AlertCircle } from 'lucide-react';
import { getProjectById } from '../services/projectService';
import ProjectMembersModal from '../components/ProjectMembersModal';

const BOARD_COLUMNS = ['To Do', 'In Progress', 'Done'];

export default function ProjectBoardPage() {
  const { id, taskId } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [membersOpen, setMembersOpen] = useState(false);

  const loadProject = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await getProjectById(id, signal);
      setProject(data);
    } catch (err) {
      if (err.name === 'AbortError') {
        return;
      }
      setError(err.message || 'Failed to load project.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    loadProject(controller.signal);
    return () => controller.abort();
  }, [loadProject]);

  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16 text-sm text-slate-600"
      >
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
        <span>Loading project board...</span>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to projects</span>
        </Link>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <span>{error || 'Project not found.'}</span>
        </div>
      </div>
    );
  }

  const isOwner = project.currentUserRole === 'Owner';

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to projects</span>
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isOwner
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {project.currentUserRole}
            </span>
          </div>

          {project.description && (
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{project.description}</p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMembersOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Users className="h-4 w-4" />
            <span>
              {isOwner ? 'Manage Members' : 'Members'} ({project.members.length})
            </span>
          </button>
        </div>
      </div>

      {taskId && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm text-indigo-800">
          Task #{taskId} details panel will be connected in Phase 4.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {BOARD_COLUMNS.map((column) => (
          <div
            key={column}
            className="flex min-h-[260px] flex-col rounded-xl border border-slate-200 bg-slate-100/70 p-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800">{column}</h2>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
                0
              </span>
            </div>
            <div className="mt-4 flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white/60 p-4 text-center text-xs text-slate-500">
              Task management and board items will be added in Phase 4.
            </div>
          </div>
        ))}
      </div>

      <ProjectMembersModal
        projectId={project.id}
        isOpen={membersOpen}
        onClose={() => setMembersOpen(false)}
        onMembersChanged={() => loadProject()}
      />
    </section>
  );
}
