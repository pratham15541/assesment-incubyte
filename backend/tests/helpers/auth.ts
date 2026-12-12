import request from 'supertest';
import type { Express } from 'express';

export async function createTestUser(
  app: Express,
  overrides: Partial<{
    name: string;
    email: string;
    password: string;
    role: 'USER' | 'ADMIN';
  }> = {}
) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: overrides.name ?? 'Test User',
      email: overrides.email ?? `user-${Date.now()}-${Math.random()}@example.com`,
      password: overrides.password ?? 'Password123!',
      role: overrides.role ?? 'USER',
    });

  return {
    user: res.body.user,
    accessToken: res.body.accessToken as string,
    refreshToken: res.body.refreshToken as string,
  };
}
