import { isTaskOverdue } from '../services/taskService';

const AVATAR_COLOR_PALETTE = [
  'bg-purple-100 text-purple-700 ring-white',
  'bg-violet-100 text-violet-700 ring-white',
  'bg-indigo-100 text-indigo-700 ring-white',
  'bg-sky-100 text-sky-700 ring-white',
  'bg-emerald-100 text-emerald-700 ring-white',
  'bg-amber-100 text-amber-700 ring-white',
  'bg-rose-100 text-rose-700 ring-white',
];

const PROJECT_ACCENT_PALETTE = [
  'bg-violet-50 text-violet-600 border-violet-100',
  'bg-indigo-50 text-indigo-600 border-indigo-100',
  'bg-sky-50 text-sky-600 border-sky-100',
  'bg-emerald-50 text-emerald-600 border-emerald-100',
  'bg-amber-50 text-amber-600 border-amber-100',
  'bg-rose-50 text-rose-600 border-rose-100',
];

function hashSeed(seed) {
  const str = String(seed ?? '');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Returns 1-2 uppercase initials from a user's display name or email.
 */
export function getInitials(name, email) {
  const trimmedName = (name || '').trim();
  if (trimmedName) {
    const parts = trimmedName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }

  const trimmedEmail = (email || '').trim();
  if (trimmedEmail) {
    const prefix = trimmedEmail.split('@')[0];
    return prefix.slice(0, 2).toUpperCase();
  }

  return '?';
}

/**
 * Returns deterministic Tailwind classes for member avatar badges.
 */
export function getAvatarColor(seed) {
  const index = hashSeed(seed) % AVATAR_COLOR_PALETTE.length;
  return AVATAR_COLOR_PALETTE[index];
}

/**
 * Returns deterministic soft-tinted icon container classes for a project card.
 */
export function getProjectAccent(projectId) {
  const numeric = Number(projectId);
  const index = Number.isFinite(numeric)
    ? Math.abs(numeric) % PROJECT_ACCENT_PALETTE.length
    : hashSeed(projectId) % PROJECT_ACCENT_PALETTE.length;
  return PROJECT_ACCENT_PALETTE[index];
}

/**
 * Formats an ISO timestamp or YYYY-MM-DD date string into a short readable label.
 */
export function formatShortDate(dateValue) {
  if (!dateValue) {
    return '';
  }

  const raw = String(dateValue);
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T00:00:00`)
    : new Date(raw);

  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Returns true if the task is assigned to the given user by ID or email.
 */
export function isTaskAssignedToUser(task, user) {
  if (!task || !user) {
    return false;
  }

  const userId = user.id ?? null;
  if (userId !== null && task.assigneeId != null && task.assigneeId === userId) {
    return true;
  }

  const userEmail = (user.email || '').trim().toLowerCase();
  if (userEmail && task.assigneeEmail && task.assigneeEmail.trim().toLowerCase() === userEmail) {
    return true;
  }

  return false;
}

/**
 * Computes per-project and workspace-wide task/project metrics from real backend data.
 */
export function computeDashboardMetrics(projects = [], projectTasksMap = {}, currentUser = null) {
  const safeProjects = Array.isArray(projects) ? projects : [];
  const totalProjects = safeProjects.length;
  const ownedProjects = safeProjects.filter((p) => p.currentUserRole === 'Owner').length;
  const sharedProjects = totalProjects - ownedProjects;

  const projectNameById = new Map(safeProjects.map((p) => [p.id, p.name]));
  const allTasks = [];
  const projectStatsById = {};

  for (const project of safeProjects) {
    const tasks = Array.isArray(projectTasksMap?.[project.id])
      ? projectTasksMap[project.id]
      : [];

    let completed = 0;
    let inProgress = 0;
    let todo = 0;
    let overdue = 0;

    for (const task of tasks) {
      if (task.status === 'Done') {
        completed += 1;
      } else if (task.status === 'In Progress') {
        inProgress += 1;
      } else {
        todo += 1;
      }

      if (isTaskOverdue(task)) {
        overdue += 1;
      }

      allTasks.push({
        ...task,
        projectName: projectNameById.get(project.id) || `Project #${project.id}`,
      });
    }

    const total = tasks.length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    projectStatsById[project.id] = {
      total,
      completed,
      inProgress,
      todo,
      overdue,
      progress,
    };
  }

  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.status === 'Done').length;
  const inProgressTasks = allTasks.filter((t) => t.status === 'In Progress').length;
  const todoTasks = totalTasks - completedTasks - inProgressTasks;
  const overdueTasks = allTasks.filter((t) => isTaskOverdue(t)).length;

  const myTaskItems = allTasks.filter((task) => isTaskAssignedToUser(task, currentUser));

  const myTasks = myTaskItems.length;
  const myOpenTasks = myTaskItems.filter((task) => task.status !== 'Done').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    totalProjects,
    ownedProjects,
    sharedProjects,
    allTasks,
    projectStatsById,
    totalTasks,
    todoTasks,
    inProgressTasks,
    completedTasks,
    overdueTasks,
    myTasks,
    myOpenTasks,
    completionRate,
  };
}
