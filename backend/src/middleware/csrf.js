// Double-submit-cookie CSRF protection.
// The server issues a random token in a readable cookie; the SPA echoes it in the
// X-CSRF-Token header on every state-changing request. A cross-site attacker can make
// the browser send cookies but cannot read the token to set the header.
import crypto from 'node:crypto';
import { config } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const CSRF_COOKIE = 'layla_csrf';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const issue = (res) => {
  const token = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false,
    secure: config.COOKIE_SECURE,
    sameSite: config.COOKIE_SAMESITE,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
};

export const csrfTokenHandler = (req, res) => {
  const existing = req.cookies?.[CSRF_COOKIE];
  res.json({ csrfToken: existing || issue(res) });
};

const safeEqual = (a, b) => {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};

export const csrfProtection = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  const cookie = req.cookies?.[CSRF_COOKIE];
  const header = req.get('x-csrf-token');
  if (!cookie || !header || !safeEqual(cookie, header)) {
    throw new ApiError(403, 'Invalid or missing CSRF token. Please refresh the page and try again.');
  }
  next();
};
