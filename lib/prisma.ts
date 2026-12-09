import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const log = process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"];
  const connectionString = process.env.DATABASE_URL;

  // Cloudflare Workers and other serverless deployments use Neon's WebSocket driver.
  // Keep the default client for build-time tooling when no runtime URL is supplied.
  if (connectionString) {
    const adapter = new PrismaNeon({ connectionString });
    return new PrismaClient({ adapter, log });
  }

  return new PrismaClient({ log });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
