import { useParams } from 'react-router-dom';

export default function ProjectBoardPage() {
  const { id, taskId } = useParams();

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Project Board #{id}</h1>
      <p className="text-sm text-slate-600">
        {taskId
          ? `Selected task #${taskId} details panel will appear here.`
          : 'Three-column Kanban board (To Do, In Progress, Done) will be implemented in Phase 4.'}
      </p>
    </section>
  );
}
