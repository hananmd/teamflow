import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  CalendarClock,
  ArrowRight,
  ListChecks,
  AlertCircle,
} from 'lucide-react';
import { isTaskOverdue } from '../services/taskService';
import { formatShortDate, getAvatarColor, getInitials } from '../utils/dashboardUtils';

const PRIORITY_BADGE_MAP = {
  High: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70',
  Medium: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70',
  Low: 'bg-slate-100 text-slate-600',
};

const STATUS_DOT_MAP = {
  Done: 'bg-emerald-500',
  'In Progress': 'bg-violet-500',
  'To Do': 'bg-slate-400',
};

function isAssignedToUser(task, currentUser) {
  const userId = currentUser?.id ?? null;
  const userEmail = (currentUser?.email || '').trim().toLowerCase();
  if (userId !== null && task.assigneeId != null && task.assigneeId === userId) {
    return true;
  }
  if (userEmail && task.assigneeEmail && task.assigneeEmail.trim().toLowerCase() === userEmail) {
    return true;
  }
  return false;
}

export function TasksOverviewPanel({ allTasks = [], currentUser = null, statsLoading = false }) {
  const [activeTab, setActiveTab] = useState('active');

  const activeTasks = useMemo(
    () => allTasks.filter((task) => task.status !== 'Done'),
    [allTasks]
  );

  const myTasks = useMemo(
    () => allTasks.filter((task) => isAssignedToUser(task, currentUser)),
    [allTasks, currentUser]
  );

  const completedTasks = useMemo(
    () => allTasks.filter((task) => task.status === 'Done'),
    [allTasks]
  );

  const tabs = [
    { id: 'active', label: 'Active Tasks', count: activeTasks.length },
    { id: 'mine', label: 'My Tasks', count: myTasks.length },
    { id: 'completed', label: 'Completed', count: completedTasks.length },
  ];

  const displayedTasks = useMemo(() => {
    const source =
      activeTab === 'mine'
        ? myTasks
        : activeTab === 'completed'
        ? completedTasks
        : activeTasks;

    return [...source]
      .sort((a, b) => {
        if (a.dueDate && b.dueDate) {
          return a.dueDate.localeCompare(b.dueDate);
        }
        if (a.dueDate) {
          return -1;
        }
        if (b.dueDate) {
          return 1;
        }
        return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
      })
      .slice(0, 6);
  }, [activeTab, activeTasks, myTasks, completedTasks]);

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <ListChecks className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Tasks Overview</h2>
            <p className="text-xs text-slate-500">Recent work across your projects</p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100/80 p-1">
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-white text-violet-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    isSelected ? 'bg-violet-100 text-violet-700' : 'bg-slate-200/70 text-slate-600'
                  }`}
                >
                  {statsLoading ? '—' : tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {statsLoading ? (
        <div className="mt-4 space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-14 animate-pulse rounded-xl border border-slate-100 bg-slate-50"
            />
          ))}
        </div>
      ) : displayedTasks.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            {activeTab === 'mine'
              ? 'No tasks assigned to you yet.'
              : activeTab === 'completed'
              ? 'No completed tasks yet.'
              : 'No active tasks across your projects.'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Open any project board above to create or update tasks.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {displayedTasks.map((task) => {
            const overdue = isTaskOverdue(task);
            const dotClass = STATUS_DOT_MAP[task.status] || 'bg-slate-400';
            const priorityClass = PRIORITY_BADGE_MAP[task.priority] || PRIORITY_BADGE_MAP.Medium;

            return (
              <Link
                key={task.id}
                to={`/projects/${task.projectId}/tasks/${task.id}`}
                className="group flex flex-col gap-2 rounded-xl border border-slate-200/70 bg-white px-4 py-3 transition-all duration-150 hover:border-purple-200 hover:bg-violet-50/30 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotClass}`} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800 transition-colors group-hover:text-violet-700">
                      {task.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {task.projectName}
                      </span>
                      <span>{task.status}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5 pl-5 sm:pl-0">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${priorityClass}`}>
                    {task.priority}
                  </span>

                  {task.dueDate && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        overdue
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      <span>{formatShortDate(task.dueDate)}</span>
                    </span>
                  )}

                  {task.assigneeName ? (
                    <span
                      title={`Assigned to ${task.assigneeName}`}
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ring-1 ${getAvatarColor(
                        task.assigneeId || task.assigneeEmail || task.assigneeName
                      )}`}
                    >
                      {getInitials(task.assigneeName, task.assigneeEmail)}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">Unassigned</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function WorkspaceSummaryRail({ metrics, statsLoading = false }) {
  const {
    allTasks = [],
    totalTasks = 0,
    todoTasks = 0,
    inProgressTasks = 0,
    completedTasks = 0,
    completionRate = 0,
  } = metrics || {};

  const donePct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const inProgressPct = totalTasks > 0 ? Math.round((inProgressTasks / totalTasks) * 100) : 0;
  const todoPct = totalTasks > 0 ? Math.max(0, 100 - donePct - inProgressPct) : 0;

  const upcomingDeadlines = useMemo(() => {
    return allTasks
      .filter((task) => task.status !== 'Done' && task.dueDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5);
  }, [allTasks]);

  return (
    <div className="space-y-6">
      {/* Task Breakdown Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Task Breakdown</h2>
            <p className="text-xs text-slate-500">Status distribution across projects</p>
          </div>
          <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
            {statsLoading ? '—' : `${completionRate}% done`}
          </span>
        </div>

        <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          {!statsLoading && totalTasks > 0 && (
            <>
              {donePct > 0 && (
                <div
                  className="bg-violet-600 transition-all duration-300"
                  style={{ width: `${donePct}%` }}
                  title={`Done: ${completedTasks}`}
                />
              )}
              {inProgressPct > 0 && (
                <div
                  className="bg-indigo-400 transition-all duration-300"
                  style={{ width: `${inProgressPct}%` }}
                  title={`In Progress: ${inProgressTasks}`}
                />
              )}
              {todoPct > 0 && (
                <div
                  className="bg-slate-300 transition-all duration-300"
                  style={{ width: `${todoPct}%` }}
                  title={`To Do: ${todoTasks}`}
                />
              )}
            </>
          )}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-lg font-bold text-slate-900">
              {statsLoading ? '—' : todoTasks}
            </p>
            <p className="mt-0.5 flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
              <span className="h-2 w-2 rounded-full bg-slate-400" />
              <span>To Do</span>
            </p>
          </div>

          <div className="rounded-xl bg-indigo-50/60 p-3">
            <p className="text-lg font-bold text-slate-900">
              {statsLoading ? '—' : inProgressTasks}
            </p>
            <p className="mt-0.5 flex items-center justify-center gap-1 text-[11px] font-medium text-indigo-700">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              <span>In Progress</span>
            </p>
          </div>

          <div className="rounded-xl bg-violet-50/70 p-3">
            <p className="text-lg font-bold text-slate-900">
              {statsLoading ? '—' : completedTasks}
            </p>
            <p className="mt-0.5 flex items-center justify-center gap-1 text-[11px] font-medium text-violet-700">
              <span className="h-2 w-2 rounded-full bg-violet-600" />
              <span>Done</span>
            </p>
          </div>
        </div>
      </div>

      {/* Upcoming & Overdue Deadlines Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <CalendarClock className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Upcoming Deadlines</h2>
              <p className="text-xs text-slate-500">Due dates needing attention</p>
            </div>
          </div>
        </div>

        {statsLoading ? (
          <div className="mt-4 space-y-2.5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-12 animate-pulse rounded-xl border border-slate-100 bg-slate-50"
              />
            ))}
          </div>
        ) : upcomingDeadlines.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-center">
            <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500" />
            <p className="mt-2 text-xs font-medium text-slate-700">
              No pending deadlines scheduled.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {upcomingDeadlines.map((task) => {
              const overdue = isTaskOverdue(task);
              return (
                <Link
                  key={task.id}
                  to={`/projects/${task.projectId}/tasks/${task.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 px-3.5 py-2.5 transition-colors hover:border-purple-200 hover:bg-violet-50/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{task.title}</p>
                    <p className="truncate text-xs text-slate-500">{task.projectName}</p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      overdue
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-violet-50 text-violet-700'
                    }`}
                  >
                    {overdue && <AlertCircle className="h-3 w-3" />}
                    <span>{formatShortDate(task.dueDate)}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        <div className="mt-4 border-t border-slate-100 pt-3">
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 transition-colors hover:text-violet-800"
          >
            <span>Open overdue reports</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
