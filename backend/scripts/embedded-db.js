import 'dotenv/config';
// Local development PostgreSQL that lives inside this project (backend/.pgdata).
// It runs on its own port (5433 by default) and never touches any other PostgreSQL
// installation on the machine. Keep this process running while you develop.
//
//   npm run db:start
//
// Credentials come from backend/.env (EMBEDDED_PG_PASSWORD / EMBEDDED_PG_PORT).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const databaseDir = path.join(root, '.pgdata');
const port = Number(process.env.EMBEDDED_PG_PORT || 5433);
const password = process.env.EMBEDDED_PG_PASSWORD;
const dbName = process.env.EMBEDDED_PG_DATABASE || 'layla_ecommerce';

if (!password) {
  console.error('EMBEDDED_PG_PASSWORD is not set in backend/.env');
  process.exit(1);
}

const pg = new EmbeddedPostgres({ databaseDir, user: 'postgres', password, port, persistent: true, onLog: () => {} });

const firstRun = !fs.existsSync(path.join(databaseDir, 'PG_VERSION'));
if (firstRun) {
  console.log('Initialising a new local database cluster in backend/.pgdata ...');
  await pg.initialise();
}
await pg.start();
if (firstRun) {
  await pg.createDatabase(dbName);
  console.log(`Created database "${dbName}"`);
}
console.log(`Embedded PostgreSQL running on localhost:${port} (database "${dbName}"). Press Ctrl+C to stop.`);

const stop = async () => {
  console.log('\nStopping embedded PostgreSQL...');
  await pg.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {}, 1 << 30);
