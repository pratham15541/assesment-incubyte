import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  MapPin,
  Search,
  SlidersHorizontal,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useEvents } from '../api/queries';
import type { EventItem, SearchEventsParams } from '../types/api';
import { formatCurrency, formatEventDate, cn } from '../lib/utils';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  SkeletonCard,
  SpotlightCard,
} from '../components/ui/Primitives';
import { BookTicketsModal } from '../components/events/BookTicketsModal';

const CATEGORIES = ['all', 'concert', 'conference', 'sports', 'theatre'] as const;

export function EventsPage() {
  const [filters, setFilters] = useState<SearchEventsParams>({});
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const { data: events, isLoading, isError, refetch } = useEvents(filters);

  const activeCategory = filters.category || 'all';
  const hasFilters = Object.values(filters).some((v) => v !== undefined && v !== '');

  function updateFilter<K extends keyof SearchEventsParams>(
    key: K,
    value: SearchEventsParams[K]
  ) {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }));
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge tone="emerald">Live schedule</Badge>
          <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-neutral-900">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Explore concerts, conferences, sports, and theatre near you and reserve seats instantly.
          </p>
        </div>
        {events && (
          <p className="text-xs font-medium text-neutral-500">
            Showing {events.length} {events.length === 1 ? 'event' : 'events'}
          </p>
        )}
      </section>

      <section
        aria-label="Search and filter events"
        className="rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              aria-label="Search by event name"
              placeholder="Search events by name..."
              value={filters.name || ''}
              onChange={(e) => updateFilter('name', e.target.value)}
              className="h-10 w-full rounded-xl border border-neutral-200 bg-white pr-3.5 pl-10 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-600 focus:outline-none focus:ring-3 focus:ring-emerald-600/15"
            />
          </div>

          <div className="relative md:w-56">
            <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              aria-label="Filter by venue"
              placeholder="Filter by venue..."
              value={filters.venue || ''}
              onChange={(e) => updateFilter('venue', e.target.value)}
              className="h-10 w-full rounded-xl border border-neutral-200 bg-white pr-3.5 pl-10 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-emerald-600 focus:outline-none focus:ring-3 focus:ring-emerald-600/15"
            />
          </div>

          <Button
            type="button"
            variant={showAdvanced ? 'secondary' : 'outline'}
            onClick={() => setShowAdvanced((v) => !v)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>

          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setFilters({})}
            >
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() =>
                  updateFilter('category', category === 'all' ? undefined : category)
                }
                className={cn(
                  'cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-all',
                  active
                    ? 'bg-neutral-900 text-white shadow-xs'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900'
                )}
              >
                {category}
              </button>
            );
          })}
        </div>

        {showAdvanced && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 grid grid-cols-1 gap-3 border-t border-neutral-100 pt-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <Input
              label="Min price ($)"
              type="number"
              min={0}
              placeholder="0"
              value={filters.minPrice || ''}
              onChange={(e) => updateFilter('minPrice', e.target.value)}
            />
            <Input
              label="Max price ($)"
              type="number"
              min={0}
              placeholder="500"
              value={filters.maxPrice || ''}
              onChange={(e) => updateFilter('maxPrice', e.target.value)}
            />
            <Input
              label="From date"
              type="date"
              value={filters.startDate || ''}
              onChange={(e) => updateFilter('startDate', e.target.value)}
            />
            <Input
              label="To date"
              type="date"
              value={filters.endDate || ''}
              onChange={(e) => updateFilter('endDate', e.target.value)}
            />
          </motion.div>
        )}
      </section>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="Could not load events"
          description="We ran into a problem fetching the event schedule. Check your connection and try again."
          action={<Button onClick={() => refetch()}>Retry</Button>}
        />
      ) : !events || events.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No matching events found"
          description={
            hasFilters
              ? 'Try clearing or widening your search filters to see more upcoming events.'
              : 'There are no upcoming events scheduled right now. Check back soon!'
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={() => setFilters({})}>
                Reset all filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event, index) => {
            const isPast = new Date(event.dateTime) <= new Date();
            const isSoldOut = event.seatsAvailable <= 0;
            const disabled = isPast || isSoldOut;
            const lowSeats = !isSoldOut && event.seatsAvailable <= 10;

            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(index * 0.04, 0.24) }}
              >
                <SpotlightCard className="flex h-full flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="violet">{event.category}</Badge>
                      <span className="font-mono text-xs text-neutral-400">
                        {event.eventCode}
                      </span>
                    </div>

                    <h2 className="mt-3.5 text-lg font-semibold leading-snug text-neutral-900">
                      {event.name}
                    </h2>

                    <div className="mt-3 space-y-1.5 text-xs text-neutral-600">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                        <span className="truncate">{event.venue}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                        <span>{formatEventDate(event.dateTime)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                        <span
                          className={cn(
                            'font-medium',
                            isSoldOut && 'text-red-600',
                            lowSeats && 'text-amber-600',
                            !isSoldOut && !lowSeats && 'text-emerald-700'
                          )}
                        >
                          {isSoldOut
                            ? 'Sold out'
                            : `${event.seatsAvailable} seats available`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-neutral-100 pt-4">
                    <div>
                      <span className="block text-[11px] uppercase tracking-wider text-neutral-400">
                        Per ticket
                      </span>
                      <span className="text-lg font-bold text-neutral-900">
                        {formatCurrency(event.ticketPrice)}
                      </span>
                    </div>

                    <Button
                      size="sm"
                      disabled={disabled}
                      onClick={() => setSelectedEvent(event)}
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      {isPast ? 'Ended' : isSoldOut ? 'Sold out' : 'Book'}
                    </Button>
                  </div>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>
      )}

      <BookTicketsModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />
    </div>
  );
}
