import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ProtectedRoute, PublicOnlyRoute } from '../components/RouteGuards';

function renderWithAuth(authValue, initialEntry) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<div>Login Screen</div>} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/projects" element={<div>Projects Screen</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('RouteGuards', () => {
  it('shows loading state without redirecting while auth status is loading', () => {
    renderWithAuth({ status: 'loading', profile: null, authError: null }, '/projects');

    expect(screen.getByRole('status')).toHaveTextContent(/checking your session/i);
    expect(screen.queryByText('Login Screen')).not.toBeInTheDocument();
    expect(screen.queryByText('Projects Screen')).not.toBeInTheDocument();
  });

  it('redirects unauthenticated users to login', () => {
    renderWithAuth({ status: 'unauthenticated', profile: null, authError: null }, '/projects');

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('allows authenticated users to access protected routes and redirects away from login', () => {
    const authValue = {
      status: 'authenticated',
      profile: { id: 1, name: 'Alice', email: 'alice@example.com' },
      authError: null,
      retrySync: vi.fn(),
      logout: vi.fn(),
    };

    const { unmount } = renderWithAuth(authValue, '/projects');
    expect(screen.getByText('Projects Screen')).toBeInTheDocument();
    unmount();

    renderWithAuth(authValue, '/login');
    expect(screen.getByText('Projects Screen')).toBeInTheDocument();
  });
});
