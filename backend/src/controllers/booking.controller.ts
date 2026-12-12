import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import * as bookingService from '../services/booking.service.js';

export async function book(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const booking = await bookingService.bookTickets(
      req.user!.id,
      String(req.params.id),
      req.body.tickets
    );
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function listMine(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const bookings = await bookingService.getUserBookings(req.user!.id);
    res.status(200).json({ bookings });
  } catch (err) {
    next(err);
  }
}

export async function cancel(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const booking = await bookingService.cancelBooking(
      req.user!.id,
      String(req.params.id)
    );
    res.status(200).json({ booking });
  } catch (err) {
    next(err);
  }
}
