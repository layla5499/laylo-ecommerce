import 'dotenv/config';
// Creates or promotes an administrator account from environment variables.
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='...' ADMIN_NAME='Store Admin' npm run create-admin
// Useful in production, where the seed script (which also creates demo data) should not run.
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME || 'Store Admin';

if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables.');
  process.exit(1);
}
if (password.length < 12) {
  console.error('ADMIN_PASSWORD must be at least 12 characters.');
  process.exit(1);
}

const prisma = new PrismaClient();
const passwordHash = await bcrypt.hash(password, 12);
const user = await prisma.user.upsert({
  where: { email },
  update: { role: 'ADMIN', passwordHash, isActive: true, tokenVersion: { increment: 1 } },
  create: { email, name, passwordHash, role: 'ADMIN' },
});
await prisma.storeSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
console.log(`Administrator ready: ${user.email}`);
await prisma.$disconnect();
