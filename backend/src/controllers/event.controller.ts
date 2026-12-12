import type { NextFunction, Request, Response } from 'express';
import * as eventService from '../services/event.service.js';
import type { SearchEventsQuery } from '../schemas/event.schema.js';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const event = await eventService.createEvent(req.body);
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function list(_req: Request, res: Response, next: NextFunction) {
  try {
    const events = await eventService.listUpcomingEvents();
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
}

export async function search(req: Request, res: Response, next: NextFunction) {
  try {
    const query = (req as Request & { validatedQuery?: SearchEventsQuery }).validatedQuery ?? {};
    const events = await eventService.searchEvents(query);
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const event = await eventService.updateEvent(String(req.params.id), req.body);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await eventService.deleteEvent(String(req.params.id));
    res.status(200).json({ message: 'Event deleted successfully' });
  } catch (err) {
    next(err);
  }
}

export async function addSeats(req: Request, res: Response, next: NextFunction) {
  try {
    const event = await eventService.addSeatsToEvent(
      String(req.params.id),
      req.body.seats
    );
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
}
