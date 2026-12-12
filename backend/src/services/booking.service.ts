import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';

export async function bookTickets(
  userId: string,
  eventId: string,
  tickets: number
) {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.dateTime <= new Date()) {
      throw new AppError(400, 'Cannot book tickets for an event that has already started or passed');
    }

    // Atomic conditional decrement to prevent overselling under concurrency
    const updated = await tx.event.updateMany({
      where: {
        id: eventId,
        seatsAvailable: { gte: tickets },
      },
      data: {
        seatsAvailable: { decrement: tickets },
      },
    });

    if (updated.count === 0) {
      throw new AppError(400, 'Not enough seats available');
    }

    const totalPrice = new Prisma.Decimal(event.ticketPrice).mul(tickets);

    return tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice,
        status: 'CONFIRMED',
      },
      include: {
        event: true,
      },
    });
  });
}

export async function getUserBookings(userId: string) {
  return prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
}

export async function cancelBooking(userId: string, bookingId: string) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }

    if (booking.userId !== userId) {
      throw new AppError(403, 'You can only cancel your own bookings');
    }

    if (booking.status === 'CANCELLED') {
      throw new AppError(400, 'Booking is already cancelled');
    }

    if (booking.event.dateTime <= new Date()) {
      throw new AppError(400, 'Cannot cancel a booking after the event has started');
    }

    const cancelled = await tx.booking.updateMany({
      where: { id: bookingId, status: 'CONFIRMED' },
      data: { status: 'CANCELLED' },
    });

    if (cancelled.count === 0) {
      throw new AppError(400, 'Booking is already cancelled');
    }

    await tx.event.update({
      where: { id: booking.eventId },
      data: {
        seatsAvailable: { increment: booking.tickets },
      },
    });

    return tx.booking.findUniqueOrThrow({
      where: { id: bookingId },
      include: { event: true },
    });
  });
}
