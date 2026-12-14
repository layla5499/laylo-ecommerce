import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => config.isTest,
    message: { message },
  });

export const apiLimiter = make(15 * 60 * 1000, 1000, 'Too many requests, please slow down.');
export const authLimiter = make(15 * 60 * 1000, 20, 'Too many authentication attempts. Please try again in 15 minutes.');
export const sensitiveLimiter = make(60 * 60 * 1000, 10, 'Too many requests. Please try again later.');
