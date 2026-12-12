import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { cleanDatabase } from './helpers/db.js';

const app = createApp();

describe('Auth API (JWT Access + Refresh)', () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a user and returns access + refresh tokens', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(typeof res.body.accessToken).toBe('string');
      expect(typeof res.body.refreshToken).toBe('string');
    });

    it('rejects duplicate email with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice 2',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
    });

    it('rejects invalid input with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'Password123!',
      });
    });

    it('logs in with valid credentials and returns tokens', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('bob@example.com');
      expect(typeof res.body.accessToken).toBe('string');
      expect(typeof res.body.refreshToken).toBe('string');
    });

    it('rejects invalid password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/refresh & /api/auth/logout', () => {
    it('rotates refresh token and rejects reuse of old refresh token', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Carol',
        email: 'carol@example.com',
        password: 'Password123!',
      });

      const oldRefreshToken = reg.body.refreshToken;

      const refreshRes = await request(app).post('/api/auth/refresh').send({
        refreshToken: oldRefreshToken,
      });

      expect(refreshRes.status).toBe(200);
      expect(typeof refreshRes.body.accessToken).toBe('string');
      expect(typeof refreshRes.body.refreshToken).toBe('string');
      expect(refreshRes.body.refreshToken).not.toBe(oldRefreshToken);

      const reuseRes = await request(app).post('/api/auth/refresh').send({
        refreshToken: oldRefreshToken,
      });
      expect(reuseRes.status).toBe(401);
    });

    it('revokes refresh token on logout', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Dave',
        email: 'dave@example.com',
        password: 'Password123!',
      });

      const logoutRes = await request(app).post('/api/auth/logout').send({
        refreshToken: reg.body.refreshToken,
      });
      expect(logoutRes.status).toBe(200);

      const refreshAfterLogout = await request(app).post('/api/auth/refresh').send({
        refreshToken: reg.body.refreshToken,
      });
      expect(refreshAfterLogout.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns authenticated user profile and rejects refresh token as Bearer', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Eve',
        email: 'eve@example.com',
        password: 'Password123!',
      });

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.accessToken}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.user.email).toBe('eve@example.com');

      const badRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.refreshToken}`);
      expect(badRes.status).toBe(401);
    });
  });
});
