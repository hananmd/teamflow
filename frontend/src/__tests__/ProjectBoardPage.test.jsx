import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import ProjectBoardPage from '../pages/ProjectBoardPage';
import { ApiError } from '../services/apiClient';
import * as projectService from '../services/projectService';
import * as taskService from '../services/taskService';

vi.mock('../services/projectService');
vi.mock('../services/taskService', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getProjectTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
  };
});

function renderBoard(
  initialEntry = '/projects/10',
  profile = { id: 1, name: 'Alice Owner', email: 'alice@example.com' }
) {
  return render(
    <AuthContext.Provider
      value={{
        profile,
        firebaseUser: { displayName: profile.name, email: profile.email },
      }}
    >
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/projects/:id" element={<ProjectBoardPage />} />
          <Route path="/projects/:id/tasks/:taskId" element={<ProjectBoardPage />} />
          <Route path="/projects" element={<div>Projects List</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('ProjectBoardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('opens TaskForm directly from TaskCard Edit button and updates the task', async () => {
    projectService.getProjectById.mockResolvedValue({
      id: 10,
      name: 'Core Platform',
      description: 'API work',
      currentUserRole: 'Owner',
      members: [
        { userId: 1, name: 'Alice Owner', email: 'alice@example.com', role: 'Owner' },
        { userId: 2, name: 'Bob Member', email: 'bob@example.com', role: 'Member' },
      ],
    });

    const initialTask = {
      id: 101,
      projectId: 10,
      title: 'Setup auth',
      description: 'Initial description',
      status: 'To Do',
      priority: 'Medium',
      dueDate: '2099-05-01',
      assigneeId: 2,
      assigneeName: 'Bob Member',
      assigneeEmail: 'bob@example.com',
    };

    taskService.getProjectTasks.mockResolvedValue({
      items: [initialTask],
      page: 1,
      pageSize: 20,
      totalCount: 1,
      totalPages: 1,
    });
    taskService.updateTask.mockResolvedValue({
      ...initialTask,
      title: 'Setup auth v2',
      priority: 'High',
    });

    renderBoard('/projects/10');

    const editButton = await screen.findByRole('button', { name: /edit setup auth/i });
    expect(screen.getByRole('button', { name: /delete setup auth/i })).toBeInTheDocument();

    fireEvent.click(editButton);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: /edit task/i })).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/title/i), {
      target: { value: 'Setup auth v2' },
    });
    fireEvent.change(within(dialog).getByLabelText(/priority/i), {
      target: { value: 'High' },
    });

    fireEvent.click(within(dialog).getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(taskService.updateTask).toHaveBeenCalledWith(101, {
        title: 'Setup auth v2',
        description: 'Initial description',
        status: 'To Do',
        priority: 'High',
        dueDate: '2099-05-01',
        assigneeId: 2,
      });
    });
  });

  it('allows assigned members to edit their own tasks without showing Delete', async () => {
    projectService.getProjectById.mockResolvedValue({
      id: 10,
      name: 'Core Platform',
      description: 'API work',
      currentUserRole: 'Member',
      members: [
        { userId: 1, name: 'Alice Owner', email: 'alice@example.com', role: 'Owner' },
        { userId: 2, name: 'Bob Member', email: 'bob@example.com', role: 'Member' },
      ],
    });

    taskService.getProjectTasks.mockResolvedValue({
      items: [
        {
          id: 101,
          projectId: 10,
          title: 'My Assigned Task',
          status: 'To Do',
          priority: 'Medium',
          dueDate: null,
          assigneeId: 2,
          assigneeName: 'Bob Member',
          assigneeEmail: 'bob@example.com',
        },
        {
          id: 102,
          projectId: 10,
          title: 'Someone Else Task',
          status: 'To Do',
          priority: 'Low',
          dueDate: null,
          assigneeId: 1,
          assigneeName: 'Alice Owner',
          assigneeEmail: 'alice@example.com',
        },
      ],
      page: 1,
      pageSize: 20,
      totalCount: 2,
      totalPages: 1,
    });

    renderBoard('/projects/10', {
      id: 2,
      name: 'Bob Member',
      email: 'bob@example.com',
    });

    expect(await screen.findByRole('button', { name: /edit my assigned task/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete my assigned task/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit someone else task/i })).not.toBeInTheDocument();
  });

  it('renders 404 NotFoundPage when project is not found', async () => {
    projectService.getProjectById.mockRejectedValue(
      new ApiError(404, 'PROJECT_NOT_FOUND', 'Project not found.')
    );
    taskService.getProjectTasks.mockRejectedValue(
      new ApiError(404, 'PROJECT_NOT_FOUND', 'Project not found.')
    );

    renderBoard('/projects/9999');

    expect(await screen.findByRole('heading', { name: /project not found/i })).toBeInTheDocument();
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to projects/i })).toHaveAttribute(
      'href',
      '/projects'
    );
  });

  it('renders 404 NotFoundPage when taskId is missing in the project', async () => {
    projectService.getProjectById.mockResolvedValue({
      id: 10,
      name: 'Core Platform',
      description: 'API work',
      currentUserRole: 'Owner',
      members: [{ userId: 1, name: 'Alice Owner', email: 'alice@example.com', role: 'Owner' }],
    });
    taskService.getProjectTasks.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      totalCount: 0,
      totalPages: 0,
    });

    renderBoard('/projects/10/tasks/999');

    expect(await screen.findByRole('heading', { name: /task not found/i })).toBeInTheDocument();
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to project board/i })).toHaveAttribute(
      'href',
      '/projects/10'
    );
  });
});
