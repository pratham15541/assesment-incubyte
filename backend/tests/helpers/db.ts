import { prisma } from '../../src/config/prisma.js';

export async function cleanDatabase() {
  await prisma.booking.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
