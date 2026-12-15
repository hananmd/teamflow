import { Link } from 'react-router-dom';
import { ArrowRight, Users, Trash2, FolderKanban, Calendar } from 'lucide-react';
import { formatShortDate, getAvatarColor, getInitials, getProjectAccent } from '../utils/dashboardUtils';

export default function ProjectCard({
  project,
  stats = null,
  members = null,
  statsLoading = false,
  onManageMembers,
  onRequestDelete,
}) {
  const isOwner = project.currentUserRole === 'Owner';
  const createdLabel = formatShortDate(project.createdAt);
  const accentClasses = getProjectAccent(project.id);

  const totalTasks = stats?.total ?? 0;
  const completedTasks = stats?.completed ?? 0;
  const progress = stats?.progress ?? 0;

  const resolvedMembers = Array.isArray(members) && members.length > 0 ? members : null;
  const visibleMembers = resolvedMembers ? resolvedMembers.slice(0, 3) : [];
  const totalMemberCount = Math.max(
    Number(project.memberCount || 0),
    resolvedMembers ? resolvedMembers.length : 0
  );
  const extraMembersCount = resolvedMembers
    ? Math.max(0, totalMemberCount - visibleMembers.length)
    : Math.max(0, totalMemberCount - 1);

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${accentClasses}`}
              aria-hidden="true"
            >
              <FolderKanban className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <Link
                to={`/projects/${project.id}`}
                className="block truncate text-base font-semibold text-slate-900 transition-colors group-hover:text-violet-700"
              >
                {project.name}
              </Link>
              <p className="text-xs text-slate-400">
                Owner: {project.ownerName || 'Workspace'}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              isOwner
                ? 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/70'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {project.currentUserRole}
          </span>
        </div>

        <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-slate-500">
          {project.description || 'No description provided.'}
        </p>
      </div>

      <div className="my-4 border-t border-dashed border-slate-200" />

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {resolvedMembers ? (
                visibleMembers.map((member) => (
                  <span
                    key={member.userId}
                    title={`${member.name} (${member.role})`}
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ring-2 ${getAvatarColor(
                      member.userId || member.email || member.name
                    )}`}
                  >
                    {getInitials(member.name, member.email)}
                  </span>
                ))
              ) : (
                <span
                  title={project.ownerName || 'Owner'}
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ring-2 ${getAvatarColor(
                    project.ownerId || project.ownerName
                  )}`}
                >
                  {getInitials(project.ownerName, '')}
                </span>
              )}

              {extraMembersCount > 0 && (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600 ring-2 ring-white">
                  +{extraMembersCount}
                </span>
              )}
            </div>
            <span className="text-xs text-slate-500">
              {totalMemberCount} {totalMemberCount === 1 ? 'member' : 'members'}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <Calendar className="h-3.5 w-3.5" />
            <span>{createdLabel}</span>
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">Project Progress</span>
            <span className="text-slate-500">
              {statsLoading
                ? 'Loading tasks...'
                : `${completedTasks}/${totalTasks} ${totalTasks === 1 ? 'task' : 'tasks'}`}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  statsLoading
                    ? 'w-1/3 animate-pulse bg-violet-200'
                    : 'bg-gradient-to-r from-violet-500 to-purple-600'
                }`}
                style={statsLoading ? undefined : { width: `${progress}%` }}
              />
            </div>
            <span className="w-9 text-right text-xs font-semibold text-slate-700">
              {statsLoading ? '—' : `${progress}%`}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Link
            to={`/projects/${project.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-600 hover:text-white"
          >
            <span>Open Board</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          {isOwner && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onManageMembers(project)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-purple-200 hover:bg-purple-50 hover:text-purple-700"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Members</span>
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(project)}
                aria-label={`Delete ${project.name}`}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
