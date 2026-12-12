import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a number' })
    .int('Tickets must be a whole number')
    .min(1, 'At least 1 ticket must be booked'),
});

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid booking ID'),
});
