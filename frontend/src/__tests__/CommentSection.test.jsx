import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthContext } from '../context/AuthContext';
import CommentSection from '../components/CommentSection';
import * as commentService from '../services/commentService';

vi.mock('../services/commentService');

function renderCommentSection() {
  return render(
    <AuthContext.Provider
      value={{
        profile: { id: 1, firebaseUid: 'uid-alice', name: 'Alice Owner', email: 'alice@example.com' },
        firebaseUser: { uid: 'uid-alice', displayName: 'Alice Owner', email: 'alice@example.com' },
      }}
    >
      <CommentSection taskId={42} />
    </AuthContext.Provider>
  );
}

describe('CommentSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    commentService.syncTaskCommentsAccess.mockResolvedValue(null);
  });

  it('renders live comments from subscription and unsubscribes on unmount', async () => {
    const unsubscribeMock = vi.fn();
    commentService.subscribeToTaskComments.mockImplementation((_taskId, onComments) => {
      onComments([
        {
          id: 'c1',
          userId: 'uid-bob',
          userName: 'Bob Member',
          message: 'Started working on this.',
          createdAt: new Date('2026-12-15T10:00:00Z'),
        },
      ]);
      return unsubscribeMock;
    });

    const { unmount } = renderCommentSection();

    expect(await screen.findByText('Started working on this.')).toBeInTheDocument();
    expect(screen.getByText('Bob Member')).toBeInTheDocument();

    unmount();
    expect(unsubscribeMock).toHaveBeenCalled();
  });

  it('validates empty comments and submits trimmed comment payload', async () => {
    commentService.subscribeToTaskComments.mockImplementation((_taskId, onComments) => {
      onComments([]);
      return vi.fn();
    });
    commentService.addTaskComment.mockResolvedValue(undefined);

    renderCommentSection();

    expect(
      await screen.findByText('No comments yet. Start the discussion below.')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /post comment/i }));
    expect(screen.getByText('Please enter a comment.')).toBeInTheDocument();
    expect(commentService.addTaskComment).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/add a comment/i), {
      target: { value: '  Looks good to merge!  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /post comment/i }));

    await waitFor(() => {
      expect(commentService.addTaskComment).toHaveBeenCalledWith(42, {
        userId: 'uid-alice',
        userName: 'Alice Owner',
        message: 'Looks good to merge!',
      });
    });
  });
});
