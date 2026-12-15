import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import App from '../App';
import NotFoundPage from '../pages/NotFoundPage';

describe('NotFoundPage', () => {
  it('renders 404 code, heading, message, Back button, and Home link', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    );

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(
      screen.getByText(/sorry, we couldn't find the page you were looking for/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^back$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^home$/i })).toHaveAttribute('href', '/projects');
  });

  it('renders NotFoundPage for unknown authenticated routes', () => {
    render(
      <AuthContext.Provider
        value={{
          status: 'authenticated',
          profile: { id: 1, name: 'Alice Owner', email: 'alice@example.com' },
          authError: null,
          logout: vi.fn(),
          retrySync: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={['/some-missing-route']}>
          <App />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByText('Not Found')).toBeInTheDocument();
  });
});
