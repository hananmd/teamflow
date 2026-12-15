import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import ProjectsPage from '../pages/ProjectsPage';
import * as projectService from '../services/projectService';
import * as taskService from '../services/taskService';

vi.mock('../services/projectService');
vi.mock('../services/taskService', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getProjectTasks: vi.fn(),
  };
});

function renderProjectsPage() {
  return render(
    <AuthContext.Provider
      value={{
        profile: { id: 1, name: 'Alice Owner', email: 'alice@example.com' },
        firebaseUser: { displayName: 'Alice Owner', email: 'alice@example.com' },
      }}
    >
      <MemoryRouter>
        <ProjectsPage />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('ProjectsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    projectService.getProjectById.mockResolvedValue({ members: [] });
    taskService.getProjectTasks.mockResolvedValue({ items: [] });
  });

  it('shows empty state when user has no projects', async () => {
    projectService.getProjects.mockResolvedValue([]);

    renderProjectsPage();

    expect(screen.getByRole('status')).toHaveTextContent(/loading your projects/i);
    expect(await screen.findByText("You don't have any projects yet.")).toBeInTheDocument();
    expect(screen.getByText('Welcome back, Alice Owner')).toBeInTheDocument();
  });

  it('renders project cards with Owner-only actions and supports creating a project', async () => {
    projectService.getProjects.mockResolvedValue([
      {
        id: 10,
        name: 'Core Platform',
        description: 'Backend API tasks',
        ownerId: 1,
        ownerName: 'Alice Owner',
        currentUserRole: 'Owner',
        memberCount: 2,
        createdAt: '2026-12-14T10:00:00Z',
      },
      {
        id: 11,
        name: 'Shared Docs',
        description: null,
        ownerId: 2,
        ownerName: 'Bob Owner',
        currentUserRole: 'Member',
        memberCount: 3,
        createdAt: '2026-12-13T10:00:00Z',
      },
    ]);

    projectService.createProject.mockResolvedValue({
      id: 12,
      name: 'New Mobile App',
      description: 'Sprint 1',
      ownerId: 1,
      ownerName: 'Alice Owner',
      currentUserRole: 'Owner',
      memberCount: 1,
      createdAt: '2026-12-15T00:00:00Z',
    });

    renderProjectsPage();

    expect(await screen.findByText('Core Platform')).toBeInTheDocument();
    expect(screen.getByText('Shared Docs')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete core platform/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete shared docs/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /create project/i })[0]);
    fireEvent.change(screen.getByLabelText(/project name/i), {
      target: { value: 'New Mobile App' },
    });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: 'Sprint 1' },
    });

    fireEvent.click(screen.getAllByRole('button', { name: /^create project$/i }).at(-1));

    await waitFor(() => {
      expect(projectService.createProject).toHaveBeenCalledWith({
        name: 'New Mobile App',
        description: 'Sprint 1',
      });
    });

    expect(await screen.findByText('New Mobile App')).toBeInTheDocument();
  });

  it('displays dashboard statistics and project progress from real task and member data', async () => {
    projectService.getProjects.mockResolvedValue([
      {
        id: 10,
        name: 'Core Platform',
        description: 'Backend API tasks',
        ownerId: 1,
        ownerName: 'Alice Owner',
        currentUserRole: 'Owner',
        memberCount: 2,
        createdAt: '2026-12-14T10:00:00Z',
      },
      {
        id: 11,
        name: 'Design System',
        description: 'UI tokens and components',
        ownerId: 2,
        ownerName: 'Bob Owner',
        currentUserRole: 'Member',
        memberCount: 2,
        createdAt: '2026-12-13T10:00:00Z',
      },
    ]);

    projectService.getProjectById.mockImplementation(async (projectId) => ({
      id: projectId,
      members: [
        { userId: 1, name: 'Alice Owner', email: 'alice@example.com', role: 'Owner' },
        { userId: 2, name: 'Bob Builder', email: 'bob@example.com', role: 'Member' },
      ],
    }));

    taskService.getProjectTasks.mockImplementation(async (projectId) => {
      if (projectId === 10) {
        return {
          items: [
            {
              id: 101,
              projectId: 10,
              title: 'Build auth middleware',
              status: 'Done',
              priority: 'High',
              dueDate: '2025-01-01',
              assigneeId: 1,
              assigneeName: 'Alice Owner',
              assigneeEmail: 'alice@example.com',
              createdAt: '2026-12-14T10:00:00Z',
              updatedAt: '2026-12-14T12:00:00Z',
            },
            {
              id: 102,
              projectId: 10,
              title: 'Fix overdue migration',
              status: 'In Progress',
              priority: 'High',
              dueDate: '2020-01-01',
              assigneeId: 1,
              assigneeName: 'Alice Owner',
              assigneeEmail: 'alice@example.com',
              createdAt: '2026-12-14T10:00:00Z',
              updatedAt: '2026-12-14T12:00:00Z',
            },
          ],
        };
      }
      return {
        items: [
          {
            id: 201,
            projectId: 11,
            title: 'Button tokens',
            status: 'To Do',
            priority: 'Medium',
            dueDate: '2099-01-01',
            assigneeId: 2,
            assigneeName: 'Bob Builder',
            assigneeEmail: 'bob@example.com',
            createdAt: '2026-12-13T10:00:00Z',
            updatedAt: '2026-12-13T12:00:00Z',
          },
        ],
      };
    });

    renderProjectsPage();

    expect(await screen.findByRole('link', { name: 'Core Platform' })).toBeInTheDocument();

    const statsGrid = screen.getByLabelText('Dashboard statistics');
    await waitFor(() => {
      expect(within(statsGrid).getByText('Total Projects')).toBeInTheDocument();
      expect(within(statsGrid).getByText('1 open assigned to you')).toBeInTheDocument();
      expect(within(statsGrid).getByText('33% overall completion rate')).toBeInTheDocument();
      expect(within(statsGrid).getByRole('link', { name: /view report/i })).toHaveAttribute(
        'href',
        '/reports'
      );
    });

    expect(screen.getByText('1/2 tasks')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('0/1 task')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });
});
