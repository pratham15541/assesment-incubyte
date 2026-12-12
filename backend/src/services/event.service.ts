import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/errors.js';
import type {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from '../schemas/event.schema.js';

export async function createEvent(input: CreateEventInput) {
  const existing = await prisma.event.findUnique({
    where: { eventCode: input.eventCode },
  });
  if (existing) {
    throw new AppError(409, `Event code "${input.eventCode}" already exists`);
  }

  return prisma.event.create({
    data: {
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: input.dateTime,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    },
  });
}

export async function listUpcomingEvents() {
  return prisma.event.findMany({
    where: {
      dateTime: { gt: new Date() },
    },
    orderBy: { dateTime: 'asc' },
  });
}

export async function searchEvents(query: SearchEventsQuery) {
  const where: Prisma.EventWhereInput = {};

  if (query.name) {
    where.name = { contains: query.name, mode: 'insensitive' };
  }
  if (query.venue) {
    where.venue = { contains: query.venue, mode: 'insensitive' };
  }
  if (query.category) {
    where.category = { equals: query.category, mode: 'insensitive' };
  }

  if (query.startDate || query.endDate) {
    where.dateTime = {
      ...(query.startDate ? { gte: query.startDate } : {}),
      ...(query.endDate ? { lte: query.endDate } : {}),
    };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.ticketPrice = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
    };
  }

  return prisma.event.findMany({
    where,
    orderBy: { dateTime: 'asc' },
  });
}

export async function updateEvent(id: string, input: UpdateEventInput) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'Event not found');
  }

  if (input.eventCode && input.eventCode !== existing.eventCode) {
    const duplicate = await prisma.event.findUnique({
      where: { eventCode: input.eventCode },
    });
    if (duplicate) {
      throw new AppError(409, `Event code "${input.eventCode}" already exists`);
    }
  }

  return prisma.event.update({
    where: { id },
    data: input,
  });
}

export async function deleteEvent(id: string) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'Event not found');
  }

  await prisma.event.delete({ where: { id } });
}

export async function addSeatsToEvent(id: string, seats: number) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'Event not found');
  }

  return prisma.event.update({
    where: { id },
    data: {
      seatsAvailable: { increment: seats },
    },
  });
}
