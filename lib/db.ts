import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function runtimeUrl(value?: string) {
  if (!value || !process.env.VERCEL) return value;
  const url = new URL(value);
  if (url.hostname.endsWith(".pooler.supabase.com") && url.port === "5432") {
    // Use transaction pooling for serverless requests. Leave migration URLs alone.
    url.port = "6543";
    url.searchParams.set("pgbouncer", "true");
    url.searchParams.set("connection_limit", "2");
    url.searchParams.set("connect_timeout", "15");
  }
  return url.toString();
}

const datasourceUrl = runtimeUrl(process.env.DATABASE_URL);
export const prisma = globalForPrisma.prisma ?? new PrismaClient(
  datasourceUrl ? { datasourceUrl } : undefined
);
globalForPrisma.prisma = prisma;
