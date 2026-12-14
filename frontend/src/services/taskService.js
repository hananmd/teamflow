import { apiRequest } from './apiClient';

export const TASK_STATUSES = ['To Do', 'In Progress', 'Done'];
export const TASK_PRIORITIES = ['Low', 'Medium', 'High'];

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isTaskOverdue(task) {
  if (!task?.dueDate || task.status === 'Done') {
    return false;
  }
  return task.dueDate < getTodayDateString();
}

export function getProjectTasks(projectId, filters = {}, signal) {
  const params = new URLSearchParams();
  if (filters.status) {
    params.set('status', filters.status);
  }
  if (filters.priority) {
    params.set('priority', filters.priority);
  }
  if (filters.search?.trim()) {
    params.set('search', filters.search.trim());
  }
  if (filters.page) {
    params.set('page', String(filters.page));
  }
  if (filters.pageSize) {
    params.set('pageSize', String(filters.pageSize));
  }

  const query = params.toString();
  const path = query
    ? `/api/projects/${projectId}/tasks?${query}`
    : `/api/projects/${projectId}/tasks`;

  return apiRequest(path, { method: 'GET', signal });
}

export function createTask(projectId, payload) {
  return apiRequest(`/api/projects/${projectId}/tasks`, {
    method: 'POST',
    body: payload,
  });
}

export function updateTask(taskId, payload) {
  return apiRequest(`/api/tasks/${taskId}`, {
    method: 'PUT',
    body: payload,
  });
}

export function deleteTask(taskId) {
  return apiRequest(`/api/tasks/${taskId}`, {
    method: 'DELETE',
  });
}
