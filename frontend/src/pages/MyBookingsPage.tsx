import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { useCancelBooking, useMyBookings } from '../api/queries';
import { ApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { BookingItem } from '../types/api';
import { formatCurrency, formatEventDate } from '../lib/utils';
import {
  Badge,
  Button,
  EmptyState,
  Modal,
  SkeletonCard,
  SpotlightCard,
} from '../components/ui/Primitives';

export function MyBookingsPage() {
  const { data: bookings, isLoading, isError, refetch } = useMyBookings();
  const cancelMutation = useCancelBooking();
  const { toast } = useToast();
  const [confirmTarget, setConfirmTarget] = useState<BookingItem | null>(null);

  async function handleConfirmCancel() {
    if (!confirmTarget) return;
    try {
      await cancelMutation.mutateAsync(confirmTarget.id);
      toast({
        variant: 'info',
        title: 'Booking cancelled',
        description: `Returned ${confirmTarget.tickets} ${confirmTarget.tickets === 1 ? 'seat' : 'seats'} for ${confirmTarget.event.name}.`,
      });
      setConfirmTarget(null);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not cancel booking',
        description:
          err instanceof ApiError ? err.message : 'Please try again.',
      });
    }
  }

  return (
    <div className="space-y-8">
      <section>
        <Badge tone="violet">Reservations</Badge>
        <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-neutral-900">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Review your confirmed tickets and cancel upcoming reservations if your plans change.
        </p>
      </section>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : isError ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="Could not load your bookings"
          description="Something went wrong while fetching your reservations."
          action={<Button onClick={() => refetch()}>Retry</Button>}
        />
      ) : !bookings || bookings.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="No bookings yet"
          description="You haven't reserved any tickets yet. Browse upcoming events to book your first seat."
          action={
            <Link to="/">
              <Button>Browse upcoming events</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bookings.map((booking, index) => {
            const eventStarted = new Date(booking.event.dateTime) <= new Date();
            const isConfirmed = booking.status === 'CONFIRMED';
            const canCancel = isConfirmed && !eventStarted;

            return (
              <motion.div
                key={booking.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(index * 0.04, 0.2) }}
              >
                <SpotlightCard className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge tone={isConfirmed ? 'emerald' : 'red'}>
                        {booking.status.toLowerCase()}
                      </Badge>
                      <h2 className="mt-2.5 text-lg font-semibold text-neutral-900">
                        {booking.event.name}
                      </h2>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-neutral-400">Total paid</span>
                      <p className="text-lg font-bold text-neutral-900">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-neutral-600">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-neutral-400" />
                      <span>{booking.event.venue}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-neutral-400" />
                      <span>{formatEventDate(booking.event.dateTime)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Ticket className="h-3.5 w-3.5 text-neutral-400" />
                      <span>
                        {booking.tickets}{' '}
                        {booking.tickets === 1 ? 'ticket' : 'tickets'} · Booked{' '}
                        {formatEventDate(booking.bookedAt)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-4">
                    <span className="font-mono text-xs text-neutral-400">
                      {booking.event.eventCode}
                    </span>
                    {canCancel ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirmTarget(booking)}
                      >
                        <XCircle className="h-3.5 w-3.5 text-red-600" />
                        Cancel booking
                      </Button>
                    ) : (
                      <span className="text-xs text-neutral-400">
                        {!isConfirmed
                          ? 'Cancelled'
                          : 'Event already started'}
                      </span>
                    )}
                  </div>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="Cancel this booking?"
        description={
          confirmTarget
            ? `This will cancel your ${confirmTarget.tickets} ${confirmTarget.tickets === 1 ? 'ticket' : 'tickets'} for ${confirmTarget.event.name} and return the seats to availability.`
            : undefined
        }
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmTarget(null)}>
            Keep booking
          </Button>
          <Button
            variant="danger"
            isLoading={cancelMutation.isPending}
            onClick={handleConfirmCancel}
          >
            Yes, cancel booking
          </Button>
        </div>
      </Modal>
    </div>
  );
}
