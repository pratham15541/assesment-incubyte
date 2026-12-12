import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../src/App';
import { tokenStorage } from '../src/api/client';

function renderApp(initialRoute = '/') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('EventPass Frontend', () => {
  beforeEach(() => {
    tokenStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users to the login page', async () => {
    renderApp('/');
    expect(
      await screen.findByRole('heading', { name: /welcome back/i })
    ).toBeInTheDocument();
  });

  it('renders upcoming events, disables sold-out events, and calculates booking total', async () => {
    tokenStorage.setTokens('mock-access', 'mock-refresh');
    const futureDate = new Date(Date.now() + 86400_000 * 5).toISOString();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            user: {
              id: 'u1',
              name: 'Alice',
              email: 'alice@example.com',
              role: 'USER',
              createdAt: futureDate,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/events')) {
        return new Response(
          JSON.stringify({
            events: [
              {
                id: 'e1',
                eventCode: 'CON-1',
                name: 'Emerald Jazz Night',
                venue: 'Blue Note',
                category: 'concert',
                dateTime: futureDate,
                ticketPrice: 50,
                seatsAvailable: 12,
              },
              {
                id: 'e2',
                eventCode: 'CON-2',
                name: 'Sold Out Gala',
                venue: 'Grand Hall',
                category: 'theatre',
                dateTime: futureDate,
                ticketPrice: 80,
                seatsAvailable: 0,
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const user = userEvent.setup();
    renderApp('/');

    expect(await screen.findByText('Emerald Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Gala')).toBeInTheDocument();

    const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
    expect(soldOutBtn).toBeDisabled();

    const bookBtn = screen.getByRole('button', { name: /^book$/i });
    await user.click(bookBtn);

    expect(
      await screen.findByRole('heading', {
        name: /book tickets for emerald jazz night/i,
      })
    ).toBeInTheDocument();

    const incBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(incBtn);

    expect(screen.getByText('$100.00')).toBeInTheDocument();
  });

  it('renders My Bookings with cancel action only for confirmed upcoming bookings', async () => {
    tokenStorage.setTokens('mock-access', 'mock-refresh');
    const futureDate = new Date(Date.now() + 86400_000 * 5).toISOString();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/me')) {
        return new Response(
          JSON.stringify({
            user: {
              id: 'u1',
              name: 'Alice',
              email: 'alice@example.com',
              role: 'USER',
              createdAt: futureDate,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/api/bookings/me')) {
        return new Response(
          JSON.stringify({
            bookings: [
              {
                id: 'b1',
                userId: 'u1',
                eventId: 'e1',
                tickets: 2,
                totalPrice: 100,
                status: 'CONFIRMED',
                bookedAt: futureDate,
                event: {
                  id: 'e1',
                  eventCode: 'CON-1',
                  name: 'Emerald Jazz Night',
                  venue: 'Blue Note',
                  category: 'concert',
                  dateTime: futureDate,
                  ticketPrice: 50,
                  seatsAvailable: 10,
                },
              },
              {
                id: 'b2',
                userId: 'u1',
                eventId: 'e2',
                tickets: 1,
                totalPrice: 75,
                status: 'CANCELLED',
                bookedAt: futureDate,
                event: {
                  id: 'e2',
                  eventCode: 'SPT-1',
                  name: 'City Marathon',
                  venue: 'Downtown',
                  category: 'sports',
                  dateTime: futureDate,
                  ticketPrice: 75,
                  seatsAvailable: 50,
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    renderApp('/bookings');

    await waitFor(() => {
      expect(screen.getByText('Emerald Jazz Night')).toBeInTheDocument();
      expect(screen.getByText('City Marathon')).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole('button', {
      name: /cancel booking/i,
    });
    expect(cancelButtons).toHaveLength(1);
  });
});
