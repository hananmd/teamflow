import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  Loader2,
  AlertCircle,
  Plus,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getProjectById } from '../services/projectService';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  createTask,
  deleteTask,
  getProjectTasks,
  updateTask,
} from '../services/taskService';
import ProjectMembersModal from '../components/ProjectMembersModal';
import TaskColumn from '../components/TaskColumn';
import TaskForm from '../components/TaskForm';
import TaskDetailsPanel from '../components/TaskDetailsPanel';
import ConfirmDialog from '../components/ConfirmDialog';
import NotFoundPage from './NotFoundPage';

const PAGE_SIZE = 20;

export default function ProjectBoardPage() {
  const { id, taskId } = useParams();
  const navigate = useNavigate();
  const { profile, firebaseUser } = useAuth();

  const [project, setProject] = useState(null);
  const [projectLoading, setProjectLoading] = useState(true);
  const [projectError, setProjectError] = useState('');
  const [projectErrorStatus, setProjectErrorStatus] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [page, setPage] = useState(1);

  const [tasksPage, setTasksPage] = useState({
    items: [],
    page: 1,
    pageSize: PAGE_SIZE,
    totalCount: 0,
    totalPages: 0,
  });
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState('');
  const [actionError, setActionError] = useState('');

  const [membersOpen, setMembersOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadProject = useCallback(
    async (signal) => {
      setProjectLoading(true);
      setProjectError('');
      setProjectErrorStatus(null);
      try {
        const data = await getProjectById(id, signal);
        setProject(data);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        setProjectError(err.message || 'Failed to load project.');
        setProjectErrorStatus(err?.status ?? null);
      } finally {
        if (!signal?.aborted) {
          setProjectLoading(false);
        }
      }
    },
    [id]
  );

  const loadTasks = useCallback(
    async (signal) => {
      setTasksLoading(true);
      setTasksError('');
      try {
        const data = await getProjectTasks(
          id,
          {
            priority: priorityFilter || undefined,
            search: debouncedSearch || undefined,
            page,
            pageSize: PAGE_SIZE,
          },
          signal
        );
        setTasksPage(data);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        setTasksError(err.message || 'Failed to load tasks.');
      } finally {
        if (!signal?.aborted) {
          setTasksLoading(false);
        }
      }
    },
    [id, priorityFilter, debouncedSearch, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProject(controller.signal);
    return () => controller.abort();
  }, [loadProject]);

  useEffect(() => {
    const controller = new AbortController();
    loadTasks(controller.signal);
    return () => controller.abort();
  }, [loadTasks]);

  const isOwner = project?.currentUserRole === 'Owner';
  const currentUserEmail = (profile?.email || firebaseUser?.email || '').trim().toLowerCase();

  const canEditTask = useCallback(
    (task) => {
      if (isOwner) {
        return true;
      }
      if (profile?.id && task.assigneeId === profile.id) {
        return true;
      }
      if (
        currentUserEmail &&
        task.assigneeEmail &&
        task.assigneeEmail.trim().toLowerCase() === currentUserEmail
      ) {
        return true;
      }
      return false;
    },
    [isOwner, profile?.id, currentUserEmail]
  );

  const tasksByStatus = useMemo(() => {
    const grouped = {
      'To Do': [],
      'In Progress': [],
      Done: [],
    };

    for (const task of tasksPage.items) {
      if (grouped[task.status]) {
        grouped[task.status].push(task);
      }
    }
    return grouped;
  }, [tasksPage.items]);

  const selectedTask = useMemo(() => {
    if (!taskId) {
      return null;
    }
    const numericId = Number(taskId);
    return tasksPage.items.find((t) => t.id === numericId) || null;
  }, [taskId, tasksPage.items]);

  function handleOpenCreate() {
    setEditingTask(null);
    setFormError('');
    setFormOpen(true);
  }

  function handleOpenEdit(task) {
    setEditingTask(task);
    setFormError('');
    setFormOpen(true);
  }

  async function handleFormSubmit(payload) {
    setFormError('');
    setFormSubmitting(true);
    try {
      if (editingTask) {
        await updateTask(editingTask.id, payload);
      } else {
        await createTask(id, payload);
      }
      setFormOpen(false);
      setEditingTask(null);
      await loadTasks();
    } catch (err) {
      setFormError(err.message || 'Failed to save task.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleStatusChange(task, newStatus) {
    if (task.status === newStatus) {
      return;
    }

    setActionError('');
    setUpdatingTaskId(task.id);
    try {
      const updated = await updateTask(task.id, {
        title: task.title,
        description: task.description,
        status: newStatus,
        priority: task.priority,
        dueDate: task.dueDate,
        assigneeId: task.assigneeId,
      });

      setTasksPage((prev) => ({
        ...prev,
        items: prev.items.map((item) => (item.id === updated.id ? updated : item)),
      }));
    } catch (err) {
      setActionError(err.message || 'Failed to update task status.');
    } finally {
      setUpdatingTaskId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    setActionError('');
    try {
      await deleteTask(deleteTarget.id);
      if (selectedTask?.id === deleteTarget.id) {
        navigate(`/projects/${id}`, { replace: true });
      }
      setDeleteTarget(null);
      await loadTasks();
    } catch (err) {
      setActionError(err.message || 'Failed to delete task.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  if (projectLoading) {
    return (
      <div
        role="status"
        className="flex items-center justify-center rounded-2xl border border-slate-200/80 bg-white py-16 text-sm text-slate-600 shadow-xs"
      >
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-violet-600" />
        <span>Loading project board...</span>
      </div>
    );
  }

  if (projectError || !project) {
    if (projectErrorStatus === 404 || (!projectError && !project)) {
      return (
        <NotFoundPage
          title="Project not found"
          description="This project doesn't exist, was deleted, or you don't have access to it."
          primaryActionLabel="Back to Projects"
          primaryActionTo="/projects"
        />
      );
    }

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
          className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <span>{projectError}</span>
          </div>
          <button
            type="button"
            onClick={() => loadProject()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const isMissingTask = Boolean(taskId && !tasksLoading && !tasksError && !selectedTask);
  if (isMissingTask) {
    return (
      <NotFoundPage
        title="Task not found"
        description="This task could not be found in this project. It may have been deleted or is no longer available."
        primaryActionLabel="Back to Project Board"
        primaryActionTo={`/projects/${id}`}
        showBackButton={false}
      />
    );
  }

  const hasActiveFilters = Boolean(debouncedSearch.trim() || priorityFilter);

  return (
    <section className="space-y-5">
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
                isOwner ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {project.currentUserRole}
            </span>
          </div>

          {project.description && (
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{project.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

          {isOwner && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-violet-700"
            >
              <Plus className="h-4 w-4" />
              <span>New Task</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search tasks by title..."
              aria-label="Search tasks by title"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="priority-filter" className="text-xs font-medium text-slate-600">
              Priority:
            </label>
            <select
              id="priority-filter"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500"
            >
              <option value="">All priorities</option>
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-xs font-medium text-slate-500">
          {tasksPage.totalCount} {tasksPage.totalCount === 1 ? 'task' : 'tasks'} total
        </p>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {tasksLoading && (
        <div
          role="status"
          className="flex items-center justify-center rounded-2xl border border-slate-200/80 bg-white py-14 text-sm text-slate-600"
        >
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-violet-600" />
          <span>Loading tasks...</span>
        </div>
      )}

      {!tasksLoading && tasksError && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{tasksError}</span>
          </div>
          <button
            type="button"
            onClick={() => loadTasks()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!tasksLoading && !tasksError && tasksPage.items.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-800">
            {hasActiveFilters
              ? 'No tasks match your current filters.'
              : 'No tasks in this project yet.'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {hasActiveFilters
              ? 'Try clearing your search or priority filter.'
              : isOwner
                ? 'Create the first task to get your team started.'
                : 'Project owners can create and assign tasks here.'}
          </p>
        </div>
      )}

      {!tasksLoading && !tasksError && tasksPage.items.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {TASK_STATUSES.map((status) => (
            <TaskColumn
              key={status}
              title={status}
              tasks={tasksByStatus[status]}
              canEditTask={canEditTask}
              isOwner={isOwner}
              updatingTaskId={updatingTaskId}
              onSelectTask={(task) => navigate(`/projects/${id}/tasks/${task.id}`)}
              onStatusChange={handleStatusChange}
              onEditTask={handleOpenEdit}
              onDeleteTask={(task) => setDeleteTarget(task)}
            />
          ))}
        </div>
      )}

      {!tasksLoading && tasksPage.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
          <span className="text-slate-600">
            Page {tasksPage.page} of {tasksPage.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={page >= tasksPage.totalPages}
              onClick={() => setPage((p) => Math.min(tasksPage.totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <TaskDetailsPanel
        task={selectedTask}
        isOwner={isOwner}
        canEdit={selectedTask ? canEditTask(selectedTask) : false}
        isUpdatingStatus={updatingTaskId === selectedTask?.id}
        onClose={() => navigate(`/projects/${id}`)}
        onEdit={(task) => handleOpenEdit(task)}
        onDelete={(task) => setDeleteTarget(task)}
        onStatusChange={handleStatusChange}
      />

      <TaskForm
        isOpen={formOpen}
        initialTask={editingTask}
        members={project.members}
        canReassign={isOwner}
        submitting={formSubmitting}
        submitError={formError}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <ProjectMembersModal
        projectId={project.id}
        isOpen={membersOpen}
        onClose={() => setMembersOpen(false)}
        onMembersChanged={() => loadProject()}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete task?"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Task"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
