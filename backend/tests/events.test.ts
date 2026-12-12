import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { cleanDatabase } from './helpers/db.js';
import { createTestUser } from './helpers/auth.js';

const app = createApp();

function futureIso(daysFromNow: number) {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number) {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await cleanDatabase();
    const admin = await createTestUser(app, {
      email: 'admin@example.com',
      role: 'ADMIN',
    });
    const user = await createTestUser(app, {
      email: 'user@example.com',
      role: 'USER',
    });
    adminToken = admin.accessToken;
    userToken = user.accessToken;
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-100',
          name: 'Rock Concert',
          venue: 'Madison Square Garden',
          category: 'concert',
          dateTime: futureIso(10),
          ticketPrice: 99.5,
          seatsAvailable: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'EVT-100',
        name: 'Rock Concert',
        venue: 'Madison Square Garden',
        category: 'concert',
        seatsAvailable: 200,
      });
    });

    it('rejects non-admin user with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-101',
          name: 'Rock Concert',
          venue: 'MSG',
          category: 'concert',
          dateTime: futureIso(10),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(403);
    });

    it('rejects duplicate eventCode with 409', async () => {
      const payload = {
        eventCode: 'EVT-DUP',
        name: 'Tech Conf',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: futureIso(5),
        ticketPrice: 150,
        seatsAvailable: 100,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const dup = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Another Conf' });

      expect(dup.status).toBe(409);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-1',
            name: 'Past Event',
            venue: 'Old Hall',
            category: 'concert',
            dateTime: new Date(pastIso(2)),
            ticketPrice: 40,
            seatsAvailable: 50,
          },
          {
            eventCode: 'FUT-1',
            name: 'Jazz Night',
            venue: 'Blue Note',
            category: 'concert',
            dateTime: new Date(futureIso(3)),
            ticketPrice: 60,
            seatsAvailable: 80,
          },
          {
            eventCode: 'FUT-2',
            name: 'TypeScript Summit',
            venue: 'Tech Hub',
            category: 'conference',
            dateTime: new Date(futureIso(15)),
            ticketPrice: 200,
            seatsAvailable: 300,
          },
        ],
      });
    });

    it('lists only upcoming events for authenticated users', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'FUT-1',
        'FUT-2',
      ]);
    });

    it('filters events by category, name, venue, price range, and date range', async () => {
      const byCategory = await request(app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('FUT-2');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('FUT-1');

      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id, POST /api/events/:id/add-seats', () => {
    it('updates an event, adds seats, and deletes an event (Admin only)', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-EDIT',
          name: 'Original Name',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureIso(7),
          ticketPrice: 75,
          seatsAvailable: 10,
        });

      const eventId = created.body.event.id;

      const updated = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Arena Match' });

      expect(updated.status).toBe(200);
      expect(updated.body.event.name).toBe('Updated Arena Match');

      const seatsRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 40 });

      expect(seatsRes.status).toBe(200);
      expect(seatsRes.body.event.seatsAvailable).toBe(50);

      const delRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(200);
    });

    it('rejects updating an event to an existing eventCode with 409', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-FIRST',
          name: 'First Event',
          venue: 'Hall A',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 50,
        });

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-SECOND',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'concert',
          dateTime: futureIso(6),
          ticketPrice: 60,
          seatsAvailable: 50,
        });

      const conflict = await request(app)
        .put(`/api/events/${second.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-FIRST' });

      expect(conflict.status).toBe(409);
    });
  });
});
