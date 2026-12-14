import { Link } from 'react-router-dom';
import { ArrowRight, Users, Trash2 } from 'lucide-react';

export default function ProjectCard({ project, onManageMembers, onRequestDelete }) {
  const isOwner = project.currentUserRole === 'Owner';
  const createdLabel = new Date(project.createdAt).toLocaleDateString();

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-3">
          <Link
            to={`/projects/${project.id}`}
            className="text-lg font-semibold text-slate-900 hover:text-indigo-600"
          >
            {project.name}
          </Link>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              isOwner
                ? 'bg-indigo-50 text-indigo-700'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {project.currentUserRole}
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-sm text-slate-600">
          {project.description || 'No description provided.'}
        </p>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            <span>
              {project.memberCount} {project.memberCount === 1 ? 'member' : 'members'}
            </span>
          </span>
          <span>Created {createdLabel}</span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <Link
            to={`/projects/${project.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-500"
          >
            <span>Open board</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          {isOwner && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onManageMembers(project)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Members</span>
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(project)}
                aria-label={`Delete ${project.name}`}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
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
