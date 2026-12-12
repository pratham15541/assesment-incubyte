import { Router } from 'express';
import * as eventController from '../controllers/event.controller.js';
import * as bookingController from '../controllers/booking.controller.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../schemas/event.schema.js';
import { bookTicketsSchema } from '../schemas/booking.schema.js';

export const eventRouter = Router();

eventRouter.use(authenticate);

/**
 * @openapi
 * /api/events:
 *   get:
 *     summary: List all upcoming events
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of upcoming events
 */
eventRouter.get('/', eventController.list);

/**
 * @openapi
 * /api/events/search:
 *   get:
 *     summary: Search events by name, venue, category, date range, or price range
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: name
 *         schema: { type: string }
 *       - in: query
 *         name: venue
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: minPrice
 *         schema: { type: number }
 *       - in: query
 *         name: maxPrice
 *         schema: { type: number }
 *     responses:
 *       200:
 *         description: Filtered events
 */
eventRouter.get(
  '/search',
  validate({ query: searchEventsQuerySchema }),
  eventController.search
);

/**
 * @openapi
 * /api/events:
 *   post:
 *     summary: Create a new event (Admin only)
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Event created
 *       403:
 *         description: Admin access required
 *       409:
 *         description: Duplicate eventCode
 */
eventRouter.post(
  '/',
  requireAdmin,
  validate({ body: createEventSchema }),
  eventController.create
);

/**
 * @openapi
 * /api/events/{id}:
 *   put:
 *     summary: Update an event (Admin only)
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Event updated
 */
eventRouter.put(
  '/:id',
  requireAdmin,
  validate({ params: eventIdParamSchema, body: updateEventSchema }),
  eventController.update
);

/**
 * @openapi
 * /api/events/{id}:
 *   delete:
 *     summary: Delete an event (Admin only)
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Event deleted
 */
eventRouter.delete(
  '/:id',
  requireAdmin,
  validate({ params: eventIdParamSchema }),
  eventController.remove
);

/**
 * @openapi
 * /api/events/{id}/add-seats:
 *   post:
 *     summary: Add seats to an event (Admin only)
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Seats added
 */
eventRouter.post(
  '/:id/add-seats',
  requireAdmin,
  validate({ params: eventIdParamSchema, body: addSeatsSchema }),
  eventController.addSeats
);

/**
 * @openapi
 * /api/events/{id}/book:
 *   post:
 *     summary: Book tickets for an upcoming event
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tickets]
 *             properties:
 *               tickets:
 *                 type: integer
 *                 minimum: 1
 *     responses:
 *       201:
 *         description: Booking confirmed
 *       400:
 *         description: Invalid ticket count, insufficient seats, or past event
 */
eventRouter.post(
  '/:id/book',
  validate({ params: eventIdParamSchema, body: bookTicketsSchema }),
  bookingController.book
);
