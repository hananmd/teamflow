import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TaskForm from '../components/TaskForm';

describe('TaskForm', () => {
  const members = [
    { userId: 1, name: 'Alice Owner', email: 'alice@example.com', role: 'Owner' },
    { userId: 2, name: 'Bob Member', email: 'bob@example.com', role: 'Member' },
  ];

  it('validates required title and blocks past due dates', () => {
    const onSubmit = vi.fn();

    render(
      <TaskForm
        isOpen
        members={members}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    fireEvent.change(screen.getByLabelText(/due date/i), {
      target: { value: '2020-01-01' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create task/i }));

    expect(screen.getByText('Task title is required.')).toBeInTheDocument();
    expect(screen.getByText('Due date cannot be in the past.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid task payload with trimmed values', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <TaskForm
        isOpen
        members={members}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    fireEvent.change(screen.getByLabelText(/title/i), {
      target: { value: '  Build task board  ' },
    });
    fireEvent.change(screen.getByLabelText(/priority/i), {
      target: { value: 'High' },
    });
    fireEvent.change(screen.getByLabelText(/status/i), {
      target: { value: 'In Progress' },
    });
    fireEvent.change(screen.getByLabelText(/due date/i), {
      target: { value: '2099-12-31' },
    });
    fireEvent.change(screen.getByLabelText(/assignee/i), {
      target: { value: '2' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create task/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Build task board',
        description: null,
        status: 'In Progress',
        priority: 'High',
        dueDate: '2099-12-31',
        assigneeId: 2,
      });
    });
  });
});
