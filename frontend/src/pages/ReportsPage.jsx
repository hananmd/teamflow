export default function ReportsPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Overdue Tasks by Assignee</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-600">
          Manager overdue task report will be connected to GET /api/reports/overdue-by-user.
        </p>
      </div>
    </section>
  );
}
