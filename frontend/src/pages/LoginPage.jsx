import { Link } from 'react-router-dom';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Sign in to TeamFlow</h1>
        <p className="mt-2 text-sm text-slate-600">
          Firebase Authentication will be connected in the next phase.
        </p>
        <div className="mt-6 flex items-center justify-between text-sm">
          <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-500">
            Create an account
          </Link>
          <Link to="/projects" className="font-medium text-slate-600 hover:text-slate-900">
            View workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
