import { apiRequest } from './apiClient';

export function getProjects(signal) {
  return apiRequest('/api/projects', { method: 'GET', signal });
}

export function createProject({ name, description }) {
  return apiRequest('/api/projects', {
    method: 'POST',
    body: {
      name: name.trim(),
      description: description?.trim() || null,
    },
  });
}

export function getProjectById(projectId, signal) {
  return apiRequest(`/api/projects/${projectId}`, { method: 'GET', signal });
}

export function deleteProject(projectId) {
  return apiRequest(`/api/projects/${projectId}`, { method: 'DELETE' });
}

export function addProjectMember(projectId, email) {
  return apiRequest(`/api/projects/${projectId}/members`, {
    method: 'POST',
    body: { email: email.trim() },
  });
}

export function removeProjectMember(projectId, userId) {
  return apiRequest(`/api/projects/${projectId}/members/${userId}`, {
    method: 'DELETE',
  });
}
