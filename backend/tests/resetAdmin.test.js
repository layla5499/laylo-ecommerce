import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { execFileSync } from 'node:child_process';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { resetAdminPassword, checkAdminPassword } from '../scripts/reset-admin-password.js';

const app = createApp();
const ADMIN = 'reset-admin@test.local';
const CUSTOMER = 'reset-customer@test.local';
const OLD = 'Old-password-1234';
const NEW = 'Brand-new-pass-5678';

async function login(email, password) {
  const agent = request.agent(app);
  const token = (await agent.get('/api/csrf-token')).body.csrfToken;
  const res = await agent.post('/api/auth/login').set('X-CSRF-Token', token).send({ email, password });
  return { res, agent };
}

beforeAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: [ADMIN, CUSTOMER] } } });
  const passwordHash = await bcrypt.hash(OLD, 4);
  await prisma.user.create({ data: { email: ADMIN, name: 'Reset Admin', passwordHash, role: 'ADMIN' } });
  await prisma.user.create({ data: { email: CUSTOMER, name: 'Reset Customer', passwordHash, role: 'CUSTOMER' } });
});
afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: [ADMIN, CUSTOMER] } } });
});

describe('reset-admin-password script', () => {
  it('validates password strength', () => {
    expect(checkAdminPassword('short1')).toMatch(/at least 12/);
    expect(checkAdminPassword('onlyletterslong')).toMatch(/letter and one number/);
    expect(checkAdminPassword('123456789012')).toMatch(/letter and one number/);
    expect(checkAdminPassword(NEW)).toBeNull();
  });

  it('sets a new password, old one stops working, existing sessions are signed out', async () => {
    const before = await login(ADMIN, OLD);
    expect(before.res.status).toBe(200);
    expect((await before.agent.get('/api/admin/dashboard')).status).toBe(200);

    await resetAdminPassword(prisma, ADMIN.toUpperCase(), NEW);

    expect((await before.agent.get('/api/admin/dashboard')).status).toBe(401); // old session revoked
    expect((await login(ADMIN, OLD)).res.status).toBe(401);
    const after = await login(ADMIN, NEW);
    expect(after.res.status).toBe(200);
    expect((await after.agent.get('/api/admin/dashboard')).status).toBe(200);
  });

  it('refuses weak passwords, customers and unknown emails without changing anything', async () => {
    await expect(resetAdminPassword(prisma, ADMIN, 'weak')).rejects.toThrow(/at least 12/);
    await expect(resetAdminPassword(prisma, CUSTOMER, NEW)).rejects.toThrow(/not an administrator/);
    await expect(resetAdminPassword(prisma, 'nobody@test.local', NEW)).rejects.toThrow(/No account found/);
    expect((await login(CUSTOMER, OLD)).res.status).toBe(200); // customer untouched
  });

  it('refuses to run without an interactive terminal (no piped passwords)', () => {
    let out = '';
    try {
      execFileSync(process.execPath, ['scripts/reset-admin-password.js'], { input: 'x\n', stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (e) {
      out = String(e.stderr);
    }
    expect(out).toMatch(/interactive terminal/);
  });
});
