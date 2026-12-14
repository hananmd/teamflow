import { Calendar, User as UserIcon, AlertCircle } from 'lucide-react';
import { TASK_STATUSES, isTaskOverdue } from '../services/taskService';

const PRIORITY_STYLES = {
  High: 'bg-red-50 text-red-700 border-red-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function TaskCard({
  task,
  canEdit,
  isUpdatingStatus = false,
  onSelect,
  onStatusChange,
}) {
  const overdue = isTaskOverdue(task);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelect(task)}
          className="text-left text-sm font-semibold text-slate-900 hover:text-indigo-600"
        >
          {task.title}
        </button>

        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
            PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
          }`}
        >
          {task.priority}
        </span>
      </div>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{task.description}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        {task.assigneeName ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
            <UserIcon className="h-3 w-3" />
            <span>{task.assigneeName}</span>
          </span>
        ) : (
          <span className="rounded-md bg-slate-50 px-2 py-0.5 text-slate-400">Unassigned</span>
        )}

        {task.dueDate && (
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 ${
              overdue ? 'bg-red-50 font-medium text-red-700' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {overdue ? (
              <AlertCircle className="h-3 w-3" />
            ) : (
              <Calendar className="h-3 w-3" />
            )}
            <span>{task.dueDate}</span>
          </span>
        )}
      </div>

      {canEdit && (
        <div className="mt-3 border-t border-slate-100 pt-2.5">
          <label className="sr-only" htmlFor={`task-status-${task.id}`}>
            Change status for {task.title}
          </label>
          <select
            id={`task-status-${task.id}`}
            value={task.status}
            disabled={isUpdatingStatus}
            onChange={(e) => onStatusChange(task, e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 disabled:opacity-60"
          >
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      )}
    </article>
  );
}
