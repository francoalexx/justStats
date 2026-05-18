import { neonConfig } from '@neondatabase/serverless';
import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient } from '@prisma/client';
import ws from 'ws';

neonConfig.webSocketConstructor = ws;
// Use HTTP fetch for one-shot queries instead of WebSockets — avoids
// "Connection terminated unexpectedly" in long-lived Next.js dev servers.
neonConfig.poolQueryViaFetch = true;

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

function createPrisma(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }
  const adapter = new PrismaNeon({ connectionString });
  return new PrismaClient({ adapter });
}

export const prisma: PrismaClient = global.__prisma ?? createPrisma();

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}
