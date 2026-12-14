import 'dotenv/config';
import { testDatabaseUrl } from './testDb.js';

process.env.DATABASE_URL = testDatabaseUrl();
process.env.NODE_ENV = 'test';
// Card payments are not exercised by the automated tests
process.env.STRIPE_SECRET_KEY = '';
process.env.STRIPE_PUBLISHABLE_KEY = '';
process.env.SMTP_HOST = '';
