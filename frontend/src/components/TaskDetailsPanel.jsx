import { X, Calendar, User as UserIcon, Pencil, Trash2, MessageSquare } from 'lucide-react';
import { TASK_STATUSES, isTaskOverdue } from '../services/taskService';

export default function TaskDetailsPanel({
  task,
  isOwner,
  canEdit,
  isUpdatingStatus = false,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}) {
  if (!task) {
    return null;
  }

  const overdue = isTaskOverdue(task);

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40" role="dialog" aria-modal="true">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div className="min-w-0 pr-3">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Task #{task.id}
            </span>
            <h2 className="mt-1 text-lg font-bold text-slate-900">{task.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task details"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              Priority: {task.priority}
            </span>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              {task.status}
            </span>
            {overdue && (
              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                Overdue
              </span>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Description
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700">
              {task.description || 'No description provided.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <div>
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <UserIcon className="h-3.5 w-3.5" />
                <span>Assignee</span>
              </span>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {task.assigneeName || 'Unassigned'}
              </p>
              {task.assigneeEmail && (
                <p className="text-xs text-slate-500">{task.assigneeEmail}</p>
              )}
            </div>

            <div>
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                <span>Due Date</span>
              </span>
              <p className={`mt-1 text-sm font-medium ${overdue ? 'text-red-700' : 'text-slate-900'}`}>
                {task.dueDate || 'No due date'}
              </p>
            </div>
          </div>

          {canEdit && (
            <div>
              <label
                htmlFor="detail-status-select"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Update Status
              </label>
              <select
                id="detail-status-select"
                value={task.status}
                disabled={isUpdatingStatus}
                onChange={(e) => onStatusChange(task, e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 disabled:opacity-60"
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(canEdit || isOwner) && (
            <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-200 pt-4">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-4 w-4" />
                  <span>Edit Task</span>
                </button>
              )}
              {isOwner && (
                <button
                  type="button"
                  onClick={() => onDelete(task)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Task</span>
                </button>
              )}
            </div>
          )}

          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <MessageSquare className="h-4 w-4 text-indigo-600" />
              <span>Comments</span>
            </div>
            <p className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
              Realtime Firestore comments will be connected in Phase 5.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
