import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { getOverdueTasksByUser } from '../services/reportService';

export default function ReportsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await getOverdueTasksByUser(signal);
      setRows(data);
    } catch (err) {
      if (err.name === 'AbortError') {
        return;
      }
      setError(err.message || 'Failed to load overdue tasks report.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadReport(controller.signal);
    return () => controller.abort();
  }, [loadReport]);

  const totalOverdue = useMemo(
    () => rows.reduce((sum, row) => sum + Number(row.overdueTaskCount || 0), 0),
    [rows]
  );

  const maxOverdue = useMemo(
    () => Math.max(1, ...rows.map((row) => Number(row.overdueTaskCount || 0))),
    [rows]
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Overdue Tasks by Assignee</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track incomplete tasks past their due date across your projects.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadReport()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <span>Total Overdue Tasks</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? '—' : totalOverdue}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Users className="h-4 w-4 text-indigo-600" />
            <span>Assignees with Overdue Work</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{loading ? '—' : rows.length}</p>
        </div>
      </div>

      {loading && (
        <div
          role="status"
          className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-14 text-sm text-slate-600"
        >
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-600" />
          <span>Loading overdue report...</span>
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="text-sm font-semibold text-red-900">Could not load report</p>
              <p className="mt-0.5 text-sm text-red-700">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadReport()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No overdue tasks across your projects.
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Every assigned task is either on schedule or already marked Done.
          </p>
        </div>
      )}

      {!loading && !error && rows.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Assignee</th>
                  <th className="px-5 py-3.5">Workload Distribution</th>
                  <th className="px-5 py-3.5 text-right">Overdue Tasks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const count = Number(row.overdueTaskCount || 0);
                  const widthPercent = Math.round((count / maxOverdue) * 100);

                  return (
                    <tr key={row.assigneeId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">{row.assigneeName}</p>
                        <p className="text-xs text-slate-500">{row.assigneeEmail}</p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="h-2.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-red-500"
                            style={{ width: `${widthPercent}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="inline-flex min-w-8 items-center justify-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                          {count}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
