import TaskCard from './TaskCard';

export default function TaskColumn({
  title,
  tasks,
  canEditTask,
  isOwner = false,
  updatingTaskId = null,
  onSelectTask,
  onStatusChange,
  onEditTask = null,
  onDeleteTask = null,
}) {
  return (
    <section
      aria-label={`${title} column`}
      className="flex min-h-[280px] flex-col rounded-xl border border-slate-200 bg-slate-100/70 p-3.5"
    >
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 shadow-2xs">
          {tasks.length}
        </span>
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-3">
        {tasks.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white/60 p-4 text-center text-xs text-slate-500">
            No tasks in {title}.
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              canEdit={canEditTask(task)}
              isOwner={isOwner}
              isUpdatingStatus={updatingTaskId === task.id}
              onSelect={onSelectTask}
              onStatusChange={onStatusChange}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
            />
          ))
        )}
      </div>
    </section>
  );
}
