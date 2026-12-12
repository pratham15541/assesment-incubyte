import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { cleanDatabase } from './helpers/db.js';
import { createTestUser } from './helpers/auth.js';

const app = createApp();

function futureDate(daysFromNow: number) {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
}

function pastDate(daysAgo: number) {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
}

describe('Bookings API', () => {
  let user1Token: string;
  let user2Token: string;
  let upcomingEventId: string;
  let pastEventId: string;

  beforeEach(async () => {
    await cleanDatabase();
    const u1 = await createTestUser(app, { email: 'u1@example.com' });
    const u2 = await createTestUser(app, { email: 'u2@example.com' });
    user1Token = u1.accessToken;
    user2Token = u2.accessToken;

    const upcoming = await prisma.event.create({
      data: {
        eventCode: 'BOOK-FUT',
        name: 'Future Concert',
        venue: 'Main Hall',
        category: 'concert',
        dateTime: futureDate(5),
        ticketPrice: 50,
        seatsAvailable: 10,
      },
    });
    upcomingEventId = upcoming.id;

    const past = await prisma.event.create({
      data: {
        eventCode: 'BOOK-PAST',
        name: 'Past Concert',
        venue: 'Old Hall',
        category: 'concert',
        dateTime: pastDate(1),
        ticketPrice: 50,
        seatsAvailable: 10,
      },
    });
    pastEventId = past.id;
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, and decrements seatsAvailable', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        eventId: upcomingEventId,
        tickets: 3,
        status: 'CONFIRMED',
      });
      expect(Number(res.body.booking.totalPrice)).toBe(150);

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(7);
    });

    it('rejects booking more tickets than available without changing seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(400);
      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(10);
    });

    it('rejects non-integer or < 1 ticket counts', async () => {
      const zeroRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 0 });
      expect(zeroRes.status).toBe(400);

      const floatRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1.5 });
      expect(floatRes.status).toBe(400);
    });

    it('rejects booking a past event', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('lists user bookings and allows owner to cancel before event starts', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const listRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.bookings).toHaveLength(1);
      expect(listRes.body.bookings[0].event.name).toBe('Future Concert');

      // Other user cannot cancel
      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user2Token}`);
      expect(otherCancel.status).toBe(403);

      // Owner cancels
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('CANCELLED');

      // Seats restored
      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(secondCancel.status).toBe(400);
    });

    it('rejects cancelling a booking after the event has started', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      // Simulate event having started
      await prisma.event.update({
        where: { id: upcomingEventId },
        data: { dateTime: pastDate(1) },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(cancelRes.status).toBe(400);
    });
  });
});
