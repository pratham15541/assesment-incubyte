import { useEffect, useState, type FormEvent } from 'react';
import { Minus, Plus, Ticket } from 'lucide-react';
import type { EventItem } from '../../types/api';
import { useBookTickets } from '../../api/queries';
import { ApiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatEventDate } from '../../lib/utils';
import { Button, Modal } from '../ui/Primitives';

export function BookTicketsModal({
  event,
  onClose,
}: {
  event: EventItem | null;
  onClose: () => void;
}) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const bookMutation = useBookTickets();
  const { toast } = useToast();

  useEffect(() => {
    setTickets(1);
    setError('');
  }, [event]);

  if (!event) return null;

  const maxSeats = event.seatsAvailable;
  const total = Number(event.ticketPrice) * tickets;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!event) return;
    setError('');
    try {
      await bookMutation.mutateAsync({ eventId: event.id, tickets });
      toast({
        variant: 'success',
        title: 'Booking confirmed!',
        description: `Reserved ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}.`,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not complete booking. Please try again.'
      );
    }
  }

  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title={`Book tickets for ${event.name}`}
      description={`${event.venue} · ${formatEventDate(event.dateTime)}`}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
          <div>
            <p className="text-sm font-medium text-neutral-900">
              Number of tickets
            </p>
            <p className="text-xs text-neutral-500">
              {maxSeats} {maxSeats === 1 ? 'seat' : 'seats'} remaining
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease tickets"
              onClick={() => setTickets((t) => Math.max(1, t - 1))}
              disabled={tickets <= 1}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              aria-label="Ticket count"
              min={1}
              max={maxSeats}
              value={tickets}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                if (!Number.isNaN(parsed)) {
                  setTickets(Math.min(maxSeats, Math.max(1, parsed)));
                }
              }}
              className="h-9 w-14 rounded-lg border border-neutral-200 bg-white text-center text-sm font-semibold text-neutral-900 focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="button"
              aria-label="Increase tickets"
              onClick={() => setTickets((t) => Math.min(maxSeats, t + 1))}
              disabled={tickets >= maxSeats}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-neutral-100 pt-4">
          <div>
            <p className="text-xs text-neutral-500">Total price</p>
            <p className="text-xl font-bold text-neutral-900">
              {formatCurrency(total)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" isLoading={bookMutation.isPending}>
              <Ticket className="h-4 w-4" />
              Confirm booking
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
