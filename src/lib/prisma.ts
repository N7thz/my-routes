import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../prisma/generated/client";

// Em runtime usamos o pooler em modo transação (DATABASE_URL). A DIRECT_URL
// (modo sessão) fica para as migrations, no prisma.config.ts.
function createClient(maxUses?: number) {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? process.env.DIRECT_URL,
    // O certificado do pooler não está na cadeia de confiança padrão do Node.
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 10_000,
    maxUses,
  });
  return new PrismaClient({ adapter });
}

// Na Cloudflare (Workers) uma conexão aberta numa requisição não pode ser
// reaproveitada por outra ("Cannot perform I/O on behalf of a different
// request"), então cada requisição ganha o próprio client. O contexto da
// Cloudflare é um objeto por requisição e serve de chave.
const perRequest = new WeakMap<object, PrismaClient>();

function cloudflareRequestKey(): object | undefined {
  const ctx = (globalThis as Record<symbol, unknown>)[Symbol.for("__cloudflare-context__")];
  return typeof ctx === "object" && ctx !== null ? ctx : undefined;
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function getClient(): PrismaClient {
  const key = cloudflareRequestKey();
  if (key) {
    let client = perRequest.get(key);
    if (!client) {
      client = createClient(1);
      perRequest.set(key, client);
    }
    return client;
  }
  // Node (dev / Vercel): um client só, reaproveitado entre requisições.
  globalForPrisma.prisma ??= createClient();
  return globalForPrisma.prisma;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
