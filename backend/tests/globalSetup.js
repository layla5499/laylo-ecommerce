import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { testDatabaseUrl } from './testDb.js';

const require = createRequire(import.meta.url);

export default async function setup() {
  const testUrl = testDatabaseUrl();
  const dbName = new URL(testUrl).pathname.slice(1);
  // Hard safety check: tests only ever touch a database whose name ends in _test
  if (!/^[a-z0-9_]+_test$/i.test(dbName)) throw new Error(`Refusing to run tests against non-test database "${dbName}"`);

  // Create the test database if needed (connect via the main database)
  const main = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });
  const exists = await main.$queryRawUnsafe(`SELECT 1 FROM pg_database WHERE datname = '${dbName}'`);
  if (!exists.length) await main.$executeRawUnsafe(`CREATE DATABASE "${dbName}"`);
  await main.$disconnect();

  // Apply migrations (non-destructive) using the local Prisma CLI
  const prismaCli = require.resolve('prisma/build/index.js');
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: testUrl }, stdio: 'pipe' });

  // Start every run from empty tables in the dedicated test database
  const db = new PrismaClient({ datasources: { db: { url: testUrl } } });
  const tables = await db.$queryRawUnsafe(`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`);
  if (tables.length) await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`);
  await db.$disconnect();
}
