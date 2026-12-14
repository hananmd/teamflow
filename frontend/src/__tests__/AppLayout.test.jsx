import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AppLayout from '../components/AppLayout';

describe('AppLayout', () => {
  it('renders navigation links and active route content', () => {
    render(
      <MemoryRouter initialEntries={['/projects']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/projects" element={<div>Projects Content</div>} />
            <Route path="/reports" element={<div>Reports Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('TeamFlow')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /projects/i })).toHaveAttribute('href', '/projects');
    expect(screen.getByRole('link', { name: /overdue reports/i })).toHaveAttribute('href', '/reports');
    expect(screen.getByText('Projects Content')).toBeInTheDocument();
  });

  it('toggles the mobile sidebar drawer open and closed', () => {
    render(
      <MemoryRouter initialEntries={['/projects']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/projects" element={<div>Projects Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    const sidebar = screen.getByLabelText('Primary navigation');
    expect(sidebar.className).toContain('-translate-x-full');

    fireEvent.click(screen.getByRole('button', { name: /toggle navigation menu/i }));
    expect(sidebar.className).toContain('translate-x-0');

    fireEvent.click(screen.getByRole('button', { name: /close navigation menu/i }));
    expect(sidebar.className).toContain('-translate-x-full');
  });
});
