import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../prisma/generated/client";

// Em runtime usamos o pooler em modo transação (DATABASE_URL). A DIRECT_URL
// (modo sessão) fica para as migrations, no prisma.config.ts.
function createClient() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? process.env.DIRECT_URL,
    // O certificado do pooler não está na cadeia de confiança padrão do Node.
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 10_000,
  });
  return new PrismaClient({ adapter });
}

// Na Cloudflare o banco vem pelo Hyperdrive (binding HYPERDRIVE no
// wrangler.jsonc), que já faz o pool e o TLS até o Supabase.
function createCloudflareClient(env: CloudflareEnv) {
  const adapter = new PrismaPg({
    connectionString: env.HYPERDRIVE?.connectionString ?? process.env.DATABASE_URL,
    maxUses: 1,
  });
  return new PrismaClient({ adapter });
}

type CloudflareEnv = { HYPERDRIVE?: { connectionString: string } };

// Na Cloudflare (Workers) uma conexão aberta numa requisição não pode ser
// reaproveitada por outra ("Cannot perform I/O on behalf of a different
// request"), então cada requisição ganha o próprio client. O contexto da
// Cloudflare é um objeto por requisição e serve de chave.
const perRequest = new WeakMap<object, PrismaClient>();

function cloudflareContext(): { env: CloudflareEnv } | undefined {
  const ctx = (globalThis as Record<symbol, unknown>)[Symbol.for("__cloudflare-context__")];
  return typeof ctx === "object" && ctx !== null ? (ctx as { env: CloudflareEnv }) : undefined;
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function getClient(): PrismaClient {
  const cf = cloudflareContext();
  if (cf) {
    let client = perRequest.get(cf);
    if (!client) {
      client = createCloudflareClient(cf.env);
      perRequest.set(cf, client);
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
