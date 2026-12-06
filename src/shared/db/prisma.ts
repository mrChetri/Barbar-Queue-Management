import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

/** Resolve the active Postgres connection string (uses DATABASE_URL_TEST under Vitest/test). */
export function resolveDatabaseUrl(): string {
  const isTestEnv =
    process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);

  const connectionString = isTestEnv
    ? (process.env.DATABASE_URL_TEST || process.env.DATABASE_URL)
    : process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      isTestEnv
        ? "DATABASE_URL_TEST (or DATABASE_URL) environment variable is missing"
        : "DATABASE_URL environment variable is missing",
    );
  }

  return connectionString;
}

/** Create or reuse the singleton PrismaClient backed by the pg driver adapter. */
export function getPrisma(): PrismaClient {
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma;
  }

  const adapter = new PrismaPg({ connectionString: resolveDatabaseUrl() });
  const client = new PrismaClient({ adapter });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
  }

  return client;
}

/** Explicitly close the cached PrismaClient connection (for test teardown). */
export async function disconnectPrisma(): Promise<void> {
  if (!globalForPrisma.prisma) {
    return;
  }
  await globalForPrisma.prisma.$disconnect();
  globalForPrisma.prisma = undefined;
}
