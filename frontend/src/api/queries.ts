import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from './client';
import type {
  BookingItem,
  EventItem,
  SearchEventsParams,
} from '../types/api';

export const queryKeys = {
  events: ['events'] as const,
  eventSearch: (params: SearchEventsParams) => ['events', 'search', params] as const,
  myBookings: ['bookings', 'me'] as const,
};

function hasSearchFilters(params: SearchEventsParams) {
  return Object.values(params).some((v) => v !== undefined && v !== '');
}

export function useEvents(params: SearchEventsParams = {}) {
  const filtering = hasSearchFilters(params);
  return useQuery({
    queryKey: filtering ? queryKeys.eventSearch(params) : queryKeys.events,
    queryFn: async () => {
      if (!filtering) {
        const res = await apiFetch<{ events: EventItem[] }>('/api/events');
        return res.events;
      }
      const searchParams = new URLSearchParams();
      for (const [key, val] of Object.entries(params)) {
        if (val !== undefined && val !== '') {
          searchParams.set(key, String(val));
        }
      }
      const res = await apiFetch<{ events: EventItem[] }>(
        `/api/events/search?${searchParams.toString()}`
      );
      return res.events;
    },
  });
}

export function useMyBookings() {
  return useQuery({
    queryKey: queryKeys.myBookings,
    queryFn: async () => {
      const res = await apiFetch<{ bookings: BookingItem[] }>('/api/bookings/me');
      return res.bookings;
    },
  });
}

export function useBookTickets() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ eventId, tickets }: { eventId: string; tickets: number }) => {
      const res = await apiFetch<{ booking: BookingItem }>(
        `/api/events/${eventId}/book`,
        {
          method: 'POST',
          body: JSON.stringify({ tickets }),
        }
      );
      return res.booking;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.events });
      qc.invalidateQueries({ queryKey: queryKeys.myBookings });
    },
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (bookingId: string) => {
      const res = await apiFetch<{ booking: BookingItem }>(
        `/api/bookings/${bookingId}/cancel`,
        { method: 'POST' }
      );
      return res.booking;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.events });
      qc.invalidateQueries({ queryKey: queryKeys.myBookings });
    },
  });
}

export interface EventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: EventPayload) => {
      const res = await apiFetch<{ event: EventItem }>('/api/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res.event;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.events }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<EventPayload>;
    }) => {
      const res = await apiFetch<{ event: EventItem }>(`/api/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return res.event;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.events }),
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiFetch(`/api/events/${id}`, { method: 'DELETE' });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.events }),
  });
}

export function useAddSeats() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, seats }: { id: string; seats: number }) => {
      const res = await apiFetch<{ event: EventItem }>(
        `/api/events/${id}/add-seats`,
        {
          method: 'POST',
          body: JSON.stringify({ seats }),
        }
      );
      return res.event;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.events }),
  });
}
