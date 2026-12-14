import { useCallback, useEffect, useState } from 'react';
import { X, Loader2, UserPlus, Trash2, AlertCircle } from 'lucide-react';
import {
  addProjectMember,
  getProjectById,
  removeProjectMember,
} from '../services/projectService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ProjectMembersModal({
  projectId,
  isOpen,
  onClose,
  onMembersChanged,
}) {
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState('');
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const loadProject = useCallback(async (signal) => {
    if (!projectId) {
      return;
    }

    setLoading(true);
    setLoadError('');
    try {
      const data = await getProjectById(projectId, signal);
      setProject(data);
    } catch (err) {
      if (err.name === 'AbortError') {
        return;
      }
      setLoadError(err.message || 'Failed to load project members.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [projectId]);

  useEffect(() => {
    if (!isOpen || !projectId) {
      return undefined;
    }

    const controller = new AbortController();
    loadProject(controller.signal);

    return () => controller.abort();
  }, [isOpen, projectId, loadProject]);

  if (!isOpen) {
    return null;
  }

  const isOwner = project?.currentUserRole === 'Owner';

  async function handleAddMember(event) {
    event.preventDefault();
    setFormError('');

    const trimmed = email.trim();
    if (!trimmed) {
      setFormError('Please enter a user email address.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setFormError('Enter a valid email address.');
      return;
    }

    setAdding(true);
    try {
      const added = await addProjectMember(projectId, trimmed);
      setEmail('');
      setProject((prev) =>
        prev ? { ...prev, members: [...prev.members, added] } : prev
      );
      onMembersChanged?.();
    } catch (err) {
      setFormError(err.message || 'Could not add member.');
    } finally {
      setAdding(false);
    }
  }

  async function handleRemoveMember(memberUserId) {
    setFormError('');
    setRemovingId(memberUserId);
    try {
      await removeProjectMember(projectId, memberUserId);
      setProject((prev) =>
        prev
          ? {
              ...prev,
              members: prev.members.filter((m) => m.userId !== memberUserId),
            }
          : prev
      );
      onMembersChanged?.();
    } catch (err) {
      setFormError(err.message || 'Could not remove member.');
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="members-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="members-modal-title" className="text-lg font-semibold text-slate-900">
              Project Members
            </h2>
            {project && <p className="text-xs text-slate-500">{project.name}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-10 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
            <span>Loading members...</span>
          </div>
        )}

        {!loading && loadError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {loadError}
          </div>
        )}

        {!loading && !loadError && project && (
          <>
            {isOwner && (
              <form onSubmit={handleAddMember} noValidate className="mt-5">
                <label htmlFor="member-email" className="block text-sm font-medium text-slate-700">
                  Add registered user by email
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="member-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="teammate@example.com"
                    className="block flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={adding}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {adding ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    <span>Add</span>
                  </button>
                </div>
              </form>
            )}

            {formError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <ul className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {project.members.map((member) => (
                <li
                  key={member.userId}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{member.name}</p>
                    <p className="truncate text-xs text-slate-500">{member.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        member.role === 'Owner'
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {member.role}
                    </span>
                    {isOwner && member.role !== 'Owner' && (
                      <button
                        type="button"
                        disabled={removingId === member.userId}
                        onClick={() => handleRemoveMember(member.userId)}
                        aria-label={`Remove ${member.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        {removingId === member.userId ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
