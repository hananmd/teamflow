import { Link } from 'react-router-dom';
import {
  FolderKanban,
  ListTodo,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

export default function DashboardStats({ metrics, statsLoading = false }) {
  const {
    totalProjects = 0,
    ownedProjects = 0,
    sharedProjects = 0,
    myTasks = 0,
    myOpenTasks = 0,
    completedTasks = 0,
    completionRate = 0,
    overdueTasks = 0,
  } = metrics || {};

  return (
    <div
      aria-label="Dashboard statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Total Projects */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
            <FolderKanban className="h-5 w-5" />
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            Workspace
          </span>
        </div>

        <div className="mt-4 flex items-baseline gap-2">
          <span className="text-3xl font-bold tracking-tight text-slate-900">
            {totalProjects}
          </span>
          <span className="text-sm font-medium text-slate-500">
            {totalProjects === 1 ? 'project' : 'projects'}
          </span>
        </div>

        <p className="mt-1 text-sm font-semibold text-slate-800">Total Projects</p>
        <p className="mt-2 text-xs text-slate-500">
          {ownedProjects} owned · {sharedProjects} shared
        </p>
      </div>

      {/* My Tasks */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
            <ListTodo className="h-5 w-5" />
          </span>
          <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-medium text-violet-700">
            Assigned
          </span>
        </div>

        <div className="mt-4 flex items-baseline gap-2">
          {statsLoading ? (
            <span className="inline-block h-9 w-12 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            <span className="text-3xl font-bold tracking-tight text-slate-900">{myTasks}</span>
          )}
          <span className="text-sm font-medium text-slate-500">
            {myTasks === 1 ? 'task' : 'tasks'}
          </span>
        </div>

        <p className="mt-1 text-sm font-semibold text-slate-800">My Tasks</p>
        <p className="mt-2 text-xs text-slate-500">
          {statsLoading
            ? 'Calculating your workload...'
            : `${myOpenTasks} open assigned to you`}
        </p>
      </div>

      {/* Completed Tasks */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
            {statsLoading ? '—' : `${completionRate}%`}
          </span>
        </div>

        <div className="mt-4 flex items-baseline gap-2">
          {statsLoading ? (
            <span className="inline-block h-9 w-12 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {completedTasks}
            </span>
          )}
          <span className="text-sm font-medium text-slate-500">done</span>
        </div>

        <p className="mt-1 text-sm font-semibold text-slate-800">Completed Tasks</p>
        <p className="mt-2 text-xs text-slate-500">
          {statsLoading
            ? 'Loading completion metrics...'
            : `${completionRate}% overall completion rate`}
        </p>
      </div>

      {/* Overdue Tasks */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md">
        <div className="flex items-center justify-between">
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${
              !statsLoading && overdueTasks > 0
                ? 'bg-rose-50 text-rose-600 ring-rose-200/80'
                : 'bg-slate-100 text-slate-600 ring-slate-200/70'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
              !statsLoading && overdueTasks > 0
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {statsLoading ? 'Checking' : overdueTasks > 0 ? 'Needs attention' : 'On track'}
          </span>
        </div>

        <div className="mt-4 flex items-baseline gap-2">
          {statsLoading ? (
            <span className="inline-block h-9 w-12 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {overdueTasks}
            </span>
          )}
          <span className="text-sm font-medium text-slate-500">overdue</span>
        </div>

        <p className="mt-1 text-sm font-semibold text-slate-800">Overdue Tasks</p>
        <div className="mt-2 text-xs">
          {statsLoading ? (
            <span className="text-slate-500">Checking task deadlines...</span>
          ) : overdueTasks > 0 ? (
            <Link
              to="/reports"
              className="inline-flex items-center gap-1 font-semibold text-rose-600 transition-colors hover:text-rose-700"
            >
              <span>View report</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span className="text-slate-500">All tasks on track</span>
          )}
        </div>
      </div>
    </div>
  );
}
