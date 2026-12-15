import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FolderPlus,
  Loader2,
  AlertCircle,
  RefreshCw,
  FolderKanban,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deleteProject, getProjectById, getProjects } from '../services/projectService';
import { getProjectTasks } from '../services/taskService';
import { computeDashboardMetrics } from '../utils/dashboardUtils';
import DashboardStats from '../components/DashboardStats';
import {
  TasksOverviewPanel,
  WorkspaceSummaryRail,
} from '../components/DashboardTasksOverview';
import ProjectCard from '../components/ProjectCard';
import CreateProjectModal from '../components/CreateProjectModal';
import ProjectMembersModal from '../components/ProjectMembersModal';
import ConfirmDialog from '../components/ConfirmDialog';

const ROLE_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'owner', label: 'Owned' },
  { id: 'member', label: 'Shared' },
];

export default function ProjectsPage() {
  const { profile, firebaseUser } = useAuth();
  const displayName = profile?.name || firebaseUser?.displayName || firebaseUser?.email || 'there';
  const currentUser = useMemo(
    () => ({
      id: profile?.id ?? null,
      name: profile?.name || firebaseUser?.displayName || '',
      email: profile?.email || firebaseUser?.email || '',
    }),
    [profile, firebaseUser]
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = (searchParams.get('q') || '').trim();
  const [roleFilter, setRoleFilter] = useState('all');

  const [projects, setProjects] = useState([]);
  const [projectTasksMap, setProjectTasksMap] = useState({});
  const [projectMembersMap, setProjectMembersMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [membersProject, setMembersProject] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadWorkspaceDetails = useCallback(async (projectList, signal) => {
    if (!Array.isArray(projectList) || projectList.length === 0) {
      setProjectTasksMap({});
      setProjectMembersMap({});
      setStatsLoading(false);
      return;
    }

    setStatsLoading(true);
    try {
      const results = await Promise.allSettled(
        projectList.map(async (project) => {
          const [tasksRes, detailRes] = await Promise.allSettled([
            getProjectTasks(project.id, { pageSize: 100 }, signal),
            getProjectById(project.id, signal),
          ]);

          return {
            projectId: project.id,
            tasks:
              tasksRes.status === 'fulfilled' && Array.isArray(tasksRes.value?.items)
                ? tasksRes.value.items
                : [],
            members:
              detailRes.status === 'fulfilled' && Array.isArray(detailRes.value?.members)
                ? detailRes.value.members
                : null,
          };
        })
      );

      if (signal?.aborted) {
        return;
      }

      const nextTasksMap = {};
      const nextMembersMap = {};
      for (const entry of results) {
        if (entry.status === 'fulfilled') {
          nextTasksMap[entry.value.projectId] = entry.value.tasks;
          if (entry.value.members) {
            nextMembersMap[entry.value.projectId] = entry.value.members;
          }
        }
      }

      setProjectTasksMap(nextTasksMap);
      setProjectMembersMap(nextMembersMap);
    } finally {
      if (!signal?.aborted) {
        setStatsLoading(false);
      }
    }
  }, []);

  const fetchProjects = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const data = await getProjects(signal);
        if (signal?.aborted) {
          return;
        }
        const safeData = Array.isArray(data) ? data : [];
        setProjects(safeData);
        setLoading(false);
        void loadWorkspaceDetails(safeData, signal);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        setError(err.message || 'Failed to load projects.');
        setLoading(false);
      }
    },
    [loadWorkspaceDetails]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchProjects(controller.signal);
    return () => controller.abort();
  }, [fetchProjects]);

  function handleProjectCreated(created) {
    setProjects((prev) => [created, ...prev]);
    setProjectTasksMap((prev) => ({
      ...prev,
      [created.id]: [],
    }));
    if (currentUser.name || currentUser.email) {
      setProjectMembersMap((prev) => ({
        ...prev,
        [created.id]: [
          {
            userId: created.ownerId || currentUser.id || 0,
            name: created.ownerName || currentUser.name || 'Owner',
            email: currentUser.email || '',
            role: 'Owner',
            joinedAt: created.createdAt,
          },
        ],
      }));
    }
    setCreateOpen(false);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    try {
      await deleteProject(deleteTarget.id);
      const removedId = deleteTarget.id;
      setProjects((prev) => prev.filter((p) => p.id !== removedId));
      setProjectTasksMap((prev) => {
        const copy = { ...prev };
        delete copy[removedId];
        return copy;
      });
      setProjectMembersMap((prev) => {
        const copy = { ...prev };
        delete copy[removedId];
        return copy;
      });
      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || 'Failed to delete project.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  function clearSearch() {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('q');
    setSearchParams(nextParams, { replace: true });
  }

  const metrics = useMemo(
    () => computeDashboardMetrics(projects, projectTasksMap, currentUser),
    [projects, projectTasksMap, currentUser]
  );

  const filteredProjects = useMemo(() => {
    const queryLower = searchQuery.toLowerCase();
    return projects.filter((project) => {
      if (roleFilter === 'owner' && project.currentUserRole !== 'Owner') {
        return false;
      }
      if (roleFilter === 'member' && project.currentUserRole === 'Owner') {
        return false;
      }
      if (queryLower) {
        const nameMatch = (project.name || '').toLowerCase().includes(queryLower);
        const descMatch = (project.description || '').toLowerCase().includes(queryLower);
        return nameMatch || descMatch;
      }
      return true;
    });
  }, [projects, roleFilter, searchQuery]);

  return (
    <section className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
            Welcome back, {displayName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track project progress, collaborate with your team, and stay ahead of deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!loading && !error && metrics.totalTasks > 0 && (
            <div className="hidden items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 shadow-xs sm:flex">
              <span className="text-xs font-medium text-slate-600">
                <strong className="font-semibold text-slate-900">
                  {metrics.completionRate}%
                </strong>{' '}
                tasks completed
              </span>
              <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-600 transition-all duration-300"
                  style={{ width: `${metrics.completionRate}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-violet-700"
          >
            <FolderPlus className="h-4 w-4" />
            <span>Create Project</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div
          role="status"
          className="flex items-center justify-center rounded-2xl border border-slate-200/80 bg-white py-16 text-sm text-slate-600 shadow-xs"
        >
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-violet-600" />
          <span>Loading your projects...</span>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center"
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Dashboard Statistics Row */}
      {!loading && !error && (
        <DashboardStats metrics={metrics} statsLoading={statsLoading} />
      )}

      {/* Empty State */}
      {!loading && !error && projects.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-xs">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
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
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-violet-700"
          >
            <FolderPlus className="h-4 w-4" />
            <span>Create Project</span>
          </button>
        </div>
      )}

      {/* Main SaaS Dashboard Content Grid */}
      {!loading && !error && projects.length > 0 && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Main Column: Projects + Tasks Overview */}
          <div className="space-y-6 xl:col-span-8">
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-semibold text-slate-900">Active Projects</h2>
                  <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                    {filteredProjects.length}
                  </span>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-medium text-purple-700 hover:bg-purple-100"
                    >
                      <span>Search: &ldquo;{searchQuery}&rdquo;</span>
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 self-start rounded-xl border border-slate-200/80 bg-white p-1 shadow-xs sm:self-auto">
                  {ROLE_FILTERS.map((filter) => {
                    const isSelected = roleFilter === filter.id;
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        onClick={() => setRoleFilter(filter.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          isSelected
                            ? 'bg-violet-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {filter.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredProjects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    No projects match the current filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRoleFilter('all');
                      clearSearch();
                    }}
                    className="mt-3 text-xs font-semibold text-violet-700 hover:underline"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filteredProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      stats={metrics.projectStatsById[project.id]}
                      members={projectMembersMap[project.id]}
                      statsLoading={statsLoading}
                      onManageMembers={(p) => setMembersProject(p)}
                      onRequestDelete={(p) => setDeleteTarget(p)}
                    />
                  ))}
                </div>
              )}
            </div>

            <TasksOverviewPanel
              allTasks={metrics.allTasks}
              currentUser={currentUser}
              statsLoading={statsLoading}
            />
          </div>

          {/* Right Summary Rail */}
          <aside className="xl:col-span-4">
            <WorkspaceSummaryRail metrics={metrics} statsLoading={statsLoading} />
          </aside>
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
