import { render, screen, fireEvent } from '@testing-library/react';
import ReportsPage from '../pages/ReportsPage';
import * as reportService from '../services/reportService';

vi.mock('../services/reportService');

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty state when there are no overdue tasks', async () => {
    reportService.getOverdueTasksByUser.mockResolvedValue([]);

    render(<ReportsPage />);

    expect(screen.getByRole('status')).toHaveTextContent(/loading overdue report/i);
    expect(
      await screen.findByText('No overdue tasks across your projects.')
    ).toBeInTheDocument();
  });

  it('renders error state and recovers on retry, displaying overdue counts per user', async () => {
    reportService.getOverdueTasksByUser
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce([
        {
          assigneeId: 2,
          assigneeName: 'Bob Member',
          assigneeEmail: 'bob@example.com',
          overdueTaskCount: 3,
        },
        {
          assigneeId: 1,
          assigneeName: 'Alice Owner',
          assigneeEmail: 'alice@example.com',
          overdueTaskCount: 1,
        },
      ]);

    render(<ReportsPage />);

    expect(await screen.findByText('Could not load report')).toBeInTheDocument();
    expect(screen.getByText('Network error')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText('Bob Member')).toBeInTheDocument();
    expect(screen.getByText('Alice Owner')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });
});
