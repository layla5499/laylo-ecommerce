import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { config } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { randomToken, sha256, toPublicUser } from '../utils/helpers.js';
import { clearAuthCookie, setAuthCookie, signToken } from '../middleware/auth.js';
import { sendPasswordResetEmail } from '../services/email.service.js';

const BCRYPT_ROUNDS = 12;
// Used to keep login timing similar whether or not the email exists
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

const startSession = (res, user) => setAuthCookie(res, signToken(user));

export async function register(req, res) {
  const { name, email, password } = req.body;
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw ApiError.conflict('An account with this email already exists');
  const user = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS), lastLoginAt: new Date() },
  });
  startSession(res, user);
  res.status(201).json({ user: toPublicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw ApiError.unauthorized('Incorrect email or password');
  if (!user.isActive) throw ApiError.forbidden('This account has been disabled. Please contact support.');
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  startSession(res, user);
  res.json({ user: toPublicUser(user) });
}

export async function logout(req, res) {
  clearAuthCookie(res);
  res.json({ message: 'Logged out' });
}

export async function me(req, res) {
  res.json({ user: req.user ? toPublicUser(req.user) : null });
}

export async function forgotPassword(req, res) {
  const user = await prisma.user.findUnique({ where: { email: req.body.email } });
  if (user && user.isActive) {
    const token = randomToken(32);
    await prisma.user.update({
      where: { id: user.id },
      data: { resetTokenHash: sha256(token), resetTokenExpiresAt: new Date(Date.now() + 30 * 60 * 1000) },
    });
    const link = `${config.CLIENT_URL.replace(/\/$/, '')}/reset-password?token=${token}`;
    await sendPasswordResetEmail(user, link);
  }
  // Same response either way so the endpoint can't be used to discover accounts
  res.json({ message: 'If an account exists for that email, a password reset link has been sent.' });
}

export async function resetPassword(req, res) {
  const { token, password } = req.body;
  const user = await prisma.user.findUnique({ where: { resetTokenHash: sha256(token) } });
  if (!user || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
    throw ApiError.badRequest('This reset link is invalid or has expired. Please request a new one.');
  }
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      tokenVersion: { increment: 1 }, // sign out every other session
    },
  });
  startSession(res, updated);
  res.json({ message: 'Your password has been reset', user: toPublicUser(updated) });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const ok = await bcrypt.compare(currentPassword, req.user.passwordHash);
  if (!ok) throw ApiError.badRequest('Your current password is incorrect');
  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, BCRYPT_ROUNDS), tokenVersion: { increment: 1 } },
  });
  startSession(res, updated);
  res.json({ message: 'Password updated' });
}

export async function logoutAll(req, res) {
  await prisma.user.update({ where: { id: req.user.id }, data: { tokenVersion: { increment: 1 } } });
  clearAuthCookie(res);
  res.json({ message: 'Signed out of all devices' });
}
