import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/ApiError.js';

export const AUTH_COOKIE = 'layla_session';

const cookieBase = () => ({
  httpOnly: true,
  secure: config.COOKIE_SECURE,
  sameSite: config.COOKIE_SAMESITE,
  path: '/',
});

export const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role, v: user.tokenVersion }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN,
    algorithm: 'HS256',
  });

export const setAuthCookie = (res, token) =>
  res.cookie(AUTH_COOKIE, token, { ...cookieBase(), maxAge: 7 * 24 * 60 * 60 * 1000 });

export const clearAuthCookie = (res) => res.clearCookie(AUTH_COOKIE, cookieBase());

async function resolveUser(req) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  // Token is revoked if the user was disabled or their tokenVersion changed (logout-all / password change)
  if (!user || !user.isActive || user.tokenVersion !== payload.v) return null;
  return user;
}

/** Attaches req.user when a valid session exists, but never rejects. */
export const optionalAuth = async (req, _res, next) => {
  req.user = await resolveUser(req);
  next();
};

/** Rejects the request with 401 unless a valid session exists. */
export const requireAuth = async (req, res, next) => {
  const user = await resolveUser(req);
  if (!user) {
    if (req.cookies?.[AUTH_COOKIE]) clearAuthCookie(res);
    throw ApiError.unauthorized();
  }
  req.user = user;
  next();
};

/** Server-side role check. Must run after requireAuth. */
export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) throw ApiError.forbidden();
  next();
};

export const requireAdmin = [requireAuth, requireRole('ADMIN')];
