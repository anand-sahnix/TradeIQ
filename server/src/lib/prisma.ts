import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// ─── Test & log DB connection on startup ─────────────────────────────────────
export async function connectDB(): Promise<void> {
  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    console.log('\x1b[32m✅ Database connected\x1b[0m');
  } catch (err: any) {
    console.error('\x1b[31m❌ Database connection failed:\x1b[0m', err.message);
    process.exit(1);
  }
}

export default prisma;
