import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

// Ensure path is loaded. LibSQL requires file:dev.db or similar
const dbUrl = process.env.DATABASE_URL || "file:./prisma/dev.db";

// Next.js dev server hot reload singleton
let prismaInstance: PrismaClient;

if (process.env.NODE_ENV === "production") {
  const adapter = new PrismaLibSql({ url: dbUrl });
  prismaInstance = new PrismaClient({ adapter });
} else {
  if (!globalForPrisma.prisma) {
    const urlPath = dbUrl.startsWith("file:") ? dbUrl : `file:${dbUrl}`;
    const adapter = new PrismaLibSql({ url: urlPath });
    globalForPrisma.prisma = new PrismaClient({ adapter });
  }
  prismaInstance = globalForPrisma.prisma;
}

export const prisma = prismaInstance;
export default prisma;
