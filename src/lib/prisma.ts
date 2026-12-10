import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * Interactive transactions keep a single connection checked out. When the
 * database lives in another region that can add up, so give them more room
 * than Prisma's 5s default instead of failing with P2028.
 */
export const TX_OPTIONS = { maxWait: 15_000, timeout: 15_000 } as const;
