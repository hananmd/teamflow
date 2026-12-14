import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Send, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  addTaskComment,
  subscribeToTaskComments,
  syncTaskCommentsAccess,
} from '../services/commentService';

function formatCommentTime(date) {
  if (!date) {
    return 'Sending...';
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function CommentSection({ taskId }) {
  const { profile, firebaseUser } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [sending, setSending] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const startSubscription = useCallback(() => {
    let active = true;
    let unsubscribe = () => {};
    const controller = new AbortController();

    setLoading(true);
    setLoadError('');

    async function init() {
      try {
        await syncTaskCommentsAccess(taskId, controller.signal);
      } catch (err) {
        if (err.name === 'AbortError' || !active) {
          return;
        }
        // Best effort: subscription will still surface Firestore permission errors if unauthorized.
      }

      if (!active) {
        return;
      }

      unsubscribe = subscribeToTaskComments(
        taskId,
        (items) => {
          if (!active) {
            return;
          }
          setComments(items);
          setLoading(false);
          setLoadError('');
        },
        (err) => {
          if (!active) {
            return;
          }
          setLoading(false);
          setLoadError(err?.message || 'Unable to load comments.');
        }
      );
    }

    init();

    return () => {
      active = false;
      controller.abort();
      unsubscribe();
    };
  }, [taskId]);

  useEffect(() => {
    if (!taskId) {
      return undefined;
    }
    return startSubscription();
  }, [taskId, retryToken, startSubscription]);

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldError('');
    setSubmitError('');

    const trimmed = message.trim();
    if (!trimmed) {
      setFieldError('Please enter a comment.');
      return;
    }
    if (trimmed.length > 1000) {
      setFieldError('Comment must be 1000 characters or fewer.');
      return;
    }

    const userId = firebaseUser?.uid || profile?.firebaseUid;
    if (!userId) {
      setSubmitError('You must be signed in to post a comment.');
      return;
    }

    const userName =
      profile?.name || firebaseUser?.displayName || firebaseUser?.email || 'Team Member';

    setSending(true);
    try {
      await addTaskComment(taskId, {
        userId,
        userName,
        message: trimmed,
      });
      setMessage('');
    } catch (err) {
      setSubmitError(err?.message || 'Failed to send comment.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="border-t border-slate-200 pt-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <MessageSquare className="h-4 w-4 text-indigo-600" />
          <span>Comments ({comments.length})</span>
        </div>
      </div>

      {loading && (
        <div
          role="status"
          className="mt-3 flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 py-6 text-xs text-slate-500"
        >
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
          <span>Connecting live comments...</span>
        </div>
      )}

      {!loading && loadError && (
        <div
          role="alert"
          className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setRetryToken((t) => t + 1)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 font-medium text-red-700 hover:bg-red-100"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !loadError && comments.length === 0 && (
        <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
          No comments yet. Start the discussion below.
        </div>
      )}

      {!loading && !loadError && comments.length > 0 && (
        <ul className="mt-3 max-h-64 space-y-2.5 overflow-y-auto pr-1">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  {comment.userName}
                </span>
                <span className="text-[11px] text-slate-400">
                  {formatCommentTime(comment.createdAt)}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                {comment.message}
              </p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-2">
        <label htmlFor="task-comment-input" className="sr-only">
          Add a comment
        </label>
        <textarea
          id="task-comment-input"
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write a comment..."
          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500"
        />

        {fieldError && <p className="text-xs text-red-600">{fieldError}</p>}
        {submitError && (
          <p role="alert" className="text-xs text-red-600">
            {submitError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {sending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>{sending ? 'Posting...' : 'Post Comment'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
