import { prisma } from '../config/prisma.js';

export const getSettings = async (db = prisma) => {
  const existing = await db.storeSettings.findUnique({ where: { id: 1 } });
  return existing ?? db.storeSettings.create({ data: { id: 1 } });
};
