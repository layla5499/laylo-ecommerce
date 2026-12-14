// Derives a separate test database URL from DATABASE_URL so tests never touch dev data.
export const testDatabaseUrl = () => {
  const url = new URL(process.env.TEST_DATABASE_URL || process.env.DATABASE_URL);
  if (!process.env.TEST_DATABASE_URL) url.pathname = `${url.pathname.replace(/\/$/, '')}_test`;
  return url.toString();
};
