import { PrismaClient } from "@prisma/client";

declare global {
  var __zamazorPrisma: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__zamazorPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

globalThis.__zamazorPrisma = prisma;
