import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";
import { getDatabaseEnv } from "@/lib/server/env";

/**
 * One client per generated PrismaClient class, kept on globalThis so it is reused by
 * every request (production) and across hot reloads (development). In development the
 * app can load this module more than once (separate server bundles, `prisma generate`),
 * each with its own class: each copy gets its own client, so no copy ever closes a
 * connection pool another copy is still using.
 */
const globalForPrisma = globalThis as unknown as { prismaClients?: WeakMap<object, PrismaClient> };

function createPrismaClient() {
  const { DATABASE_URL } = getDatabaseEnv();
  const adapter = new PrismaPg({
    connectionString: DATABASE_URL,
    connectionTimeoutMillis: 10_000,
    max: 5,
  });
  return new PrismaClient({ adapter });
}

export function getPrisma() {
  const clients = (globalForPrisma.prismaClients ??= new WeakMap());
  let prisma = clients.get(PrismaClient);
  if (!prisma) {
    prisma = createPrismaClient();
    clients.set(PrismaClient, prisma);
  }
  return prisma;
}
