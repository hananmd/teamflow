import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';

function renderLoginPage(loginMock = vi.fn().mockResolvedValue(undefined)) {
  render(
    <AuthContext.Provider value={{ login: loginMock }}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthContext.Provider>
  );
  return { loginMock };
}

describe('LoginPage', () => {
  it('renders the left-side showcase image and right-side Login/Register tabs', () => {
    renderLoginPage();

    const image = screen.getByRole('img', {
      name: /team collaborating around a laptop and kanban task board/i,
    });
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute(
      'src',
      encodeURI('/images/Collaborative Team Productivity Workspace.png')
    );

    const loginTab = screen.getByRole('tab', { name: 'Login' });
    const registerTab = screen.getByRole('tab', { name: 'Register' });
    expect(loginTab).toHaveAttribute('aria-selected', 'true');
    expect(loginTab).toHaveAttribute('href', '/login');
    expect(registerTab).toHaveAttribute('aria-selected', 'false');
    expect(registerTab).toHaveAttribute('href', '/register');
  });

  it('validates fields and calls login on valid submit', async () => {
    const { loginMock } = renderLoginPage();

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByText('Email address is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'jane@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('jane@example.com', 'secret123');
    });
  });
});
