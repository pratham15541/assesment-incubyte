import { useState, type FormEvent } from 'react';
import { Edit3, Plus, PlusCircle, Trash2 } from 'lucide-react';
import {
  useAddSeats,
  useCreateEvent,
  useDeleteEvent,
  useEvents,
  useUpdateEvent,
  type EventPayload,
} from '../api/queries';
import { ApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { EventItem } from '../types/api';
import { formatCurrency, formatEventDate } from '../lib/utils';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  SkeletonCard,
} from '../components/ui/Primitives';

const emptyForm = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function toLocalDateTimeInput(iso: string) {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AdminEventsPage() {
  const { data: events, isLoading } = useEvents();
  const createMutation = useCreateEvent();
  const updateMutation = useUpdateEvent();
  const deleteMutation = useDeleteEvent();
  const addSeatsMutation = useAddSeats();
  const { toast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');

  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  function openCreate() {
    setEditingEvent(null);
    setForm(emptyForm);
    setFormError('');
    setFormOpen(true);
  }

  function openEdit(event: EventItem) {
    setEditingEvent(event);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalDateTimeInput(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
    setFormError('');
    setFormOpen(true);
  }

  async function handleSaveEvent(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    const payload: EventPayload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingEvent) {
        await updateMutation.mutateAsync({ id: editingEvent.id, payload });
        toast({ variant: 'success', title: 'Event updated' });
      } else {
        await createMutation.mutateAsync(payload);
        toast({ variant: 'success', title: 'Event created' });
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : 'Failed to save event.'
      );
    }
  }

  async function handleAddSeats(e: FormEvent) {
    e.preventDefault();
    if (!seatsTarget) return;
    try {
      await addSeatsMutation.mutateAsync({
        id: seatsTarget.id,
        seats: Number(seatsToAdd),
      });
      toast({
        variant: 'success',
        title: 'Seats added',
        description: `Added ${seatsToAdd} seats to ${seatsTarget.name}.`,
      });
      setSeatsTarget(null);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not add seats',
        description: err instanceof ApiError ? err.message : 'Try again.',
      });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast({
        variant: 'info',
        title: 'Event deleted',
        description: `${deleteTarget.name} was removed.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not delete event',
        description: err instanceof ApiError ? err.message : 'Try again.',
      });
    }
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge tone="violet">Admin console</Badge>
          <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-neutral-900">
            Manage Events
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Create upcoming events, update details, expand seat capacity, or remove events.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New event
        </Button>
      </section>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : !events || events.length === 0 ? (
        <EmptyState
          icon={<PlusCircle className="h-6 w-6" />}
          title="No upcoming events"
          description="Create your first event so attendees can discover and book tickets."
          action={<Button onClick={openCreate}>Create event</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50/80 text-xs uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Event</th>
                  <th className="px-5 py-3.5 font-medium">Category</th>
                  <th className="px-5 py-3.5 font-medium">Date & Venue</th>
                  <th className="px-5 py-3.5 font-medium">Price</th>
                  <th className="px-5 py-3.5 font-medium">Seats</th>
                  <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-neutral-50/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-neutral-900">{event.name}</p>
                      <p className="font-mono text-xs text-neutral-400">
                        {event.eventCode}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <Badge tone="violet">{event.category}</Badge>
                    </td>
                    <td className="px-5 py-4 text-xs text-neutral-600">
                      <p>{formatEventDate(event.dateTime)}</p>
                      <p className="text-neutral-400">{event.venue}</p>
                    </td>
                    <td className="px-5 py-4 font-medium text-neutral-900">
                      {formatCurrency(event.ticketPrice)}
                    </td>
                    <td className="px-5 py-4">
                      <Badge tone={event.seatsAvailable > 0 ? 'emerald' : 'red'}>
                        {event.seatsAvailable}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSeatsTarget(event);
                            setSeatsToAdd('25');
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Seats
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Edit ${event.name}`}
                          onClick={() => openEdit(event)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${event.name}`}
                          onClick={() => setDeleteTarget(event)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingEvent ? 'Edit event' : 'Create new event'}
        description="Fill in the event details below. Event codes must be unique."
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Event code"
              required
              placeholder="EVT-2026"
              value={form.eventCode}
              onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="event-category"
                className="block text-xs font-medium tracking-wide text-neutral-700"
              >
                Category
              </label>
              <select
                id="event-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
            </div>
          </div>

          <Input
            label="Event name"
            required
            placeholder="Indie Music Night"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />

          <Input
            label="Venue"
            required
            placeholder="Grand Symphony Hall"
            value={form.venue}
            onChange={(e) => setForm({ ...form, venue: e.target.value })}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Date & time"
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
            />
            <Input
              label="Price ($)"
              type="number"
              step="0.01"
              min="0"
              required
              value={form.ticketPrice}
              onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
            />
            <Input
              label="Seats"
              type="number"
              min="0"
              required
              value={form.seatsAvailable}
              onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={createMutation.isPending || updateMutation.isPending}
            >
              {editingEvent ? 'Save changes' : 'Create event'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(seatsTarget)}
        onClose={() => setSeatsTarget(null)}
        title={`Add seats to ${seatsTarget?.name ?? ''}`}
        description={`Current availability: ${seatsTarget?.seatsAvailable ?? 0} seats`}
      >
        <form onSubmit={handleAddSeats} className="space-y-4">
          <Input
            label="Seats to add"
            type="number"
            min="1"
            required
            value={seatsToAdd}
            onChange={(e) => setSeatsToAdd(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSeatsTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={addSeatsMutation.isPending}>
              Add seats
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete event?"
        description={`Are you sure you want to delete "${deleteTarget?.name ?? ''}"? This cannot be undone.`}
      >
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={deleteMutation.isPending}
            onClick={handleDelete}
          >
            Delete event
          </Button>
        </div>
      </Modal>
    </div>
  );
}
