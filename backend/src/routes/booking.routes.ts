import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { bookingIdParamSchema } from '../schemas/booking.schema.js';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

/**
 * @openapi
 * /api/bookings/me:
 *   get:
 *     summary: View the logged-in user's bookings
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user's bookings
 */
bookingRouter.get('/me', bookingController.listMine);

/**
 * @openapi
 * /api/bookings/{id}/cancel:
 *   post:
 *     summary: Cancel a booking (owner only, before event starts)
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Booking cancelled and seats returned
 *       400:
 *         description: Already cancelled or event already started
 *       403:
 *         description: Not the booking owner
 */
bookingRouter.post(
  '/:id/cancel',
  validate({ params: bookingIdParamSchema }),
  bookingController.cancel
);
