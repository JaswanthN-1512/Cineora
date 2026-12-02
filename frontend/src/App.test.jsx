import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect } from 'vitest';
import App from './App';

function renderApp() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  );
}

describe('Cineora Phase 2 — Design System & Homepage', () => {
  it('renders Cineora branding, navigation, and all homepage sections', () => {
    renderApp();
    expect(screen.getAllByText('CINEORA').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Now Showing' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Trending Movies' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Coming Soon' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cineora SeatVision' })).toBeInTheDocument();
    expect(screen.getByText('See Your View Before You Book')).toBeInTheDocument();
  });

  it('filters Now Showing movies by language', () => {
    renderApp();
    const tamilBtn = screen.getByRole('button', { name: 'Tamil' });
    fireEvent.click(tamilBtn);
    expect(screen.getAllByText('Vaanam Kadal').length).toBeGreaterThan(0);
    expect(screen.queryByText('Monsoon Raga')).not.toBeInTheDocument();
  });

  it('allows changing the selected city from the city modal', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Select city' }));
    expect(screen.getByText('Select Your City')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Bengaluru' }));
    expect(screen.getByText('Featured Cinemas in Bengaluru')).toBeInTheDocument();
  });

  it('navigates to login page and offers demo quick-fill buttons', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Login / Sign Up' }));
    expect(screen.getByText('Welcome back to Cineora')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Customer Demo' })).toBeInTheDocument();
  });
});
