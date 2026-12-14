import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import ProjectsPage from '../pages/ProjectsPage';
import * as projectService from '../services/projectService';

vi.mock('../services/projectService');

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
});
