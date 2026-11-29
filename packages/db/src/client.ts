import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const CLOUDFLARE_CONTEXT_SYMBOL = Symbol.for("__cloudflare-context__");

function isCloudflareWorkersRuntime(): boolean {
  const g = globalThis as Record<PropertyKey, unknown>;
  return (
    typeof g[CLOUDFLARE_CONTEXT_SYMBOL] !== "undefined" ||
    typeof g.WebSocketPair !== "undefined" ||
    (typeof navigator !== "undefined" &&
      typeof navigator.userAgent === "string" &&
      navigator.userAgent.includes("Cloudflare-Workers"))
  );
}

function getHyperdriveConnectionString(): string | undefined {
  const g = globalThis as Record<PropertyKey, unknown>;
  const cfCtx = g[CLOUDFLARE_CONTEXT_SYMBOL] as
    | { env?: { HYPERDRIVE?: { connectionString?: string } } }
    | undefined;
  return cfCtx?.env?.HYPERDRIVE?.connectionString;
}

function createPrismaInstance(): PrismaClient {
  const log: Array<"error" | "warn"> =
    process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"];

  const hyperdriveUrl = getHyperdriveConnectionString();
  if (hyperdriveUrl) {
    // Cloudflare Hyperdrive handles TLS + connection pooling to Supabase externally.
    // maxUses: 1 ensures sockets close cleanly at request end without leaking across isolates.
    const adapter = new PrismaPg({
      connectionString: hyperdriveUrl,
      max: 1,
      maxUses: 1,
    });
    return new PrismaClient({ adapter, log });
  }

  const connectionString = process.env.DATABASE_URL || process.env.DIRECT_URL;
  if (connectionString) {
    const isWorker = isCloudflareWorkersRuntime();
    const adapter = new PrismaPg({
      connectionString,
      max: isWorker ? 1 : 5,
      maxUses: isWorker ? 1 : undefined,
      idleTimeoutMillis: isWorker ? 1000 : 10000,
      ssl: connectionString.includes("supabase.com")
        ? { rejectUnauthorized: false }
        : undefined,
    });
    return new PrismaClient({ adapter, log });
  }

  // Fallback for build-time static analysis when DATABASE_URL is absent
  const fallbackAdapter = new PrismaPg({
    connectionString: "postgresql://localhost:5432/postgres",
    max: 1,
  });
  return new PrismaClient({ adapter: fallbackAdapter, log });
}

const globalForPrisma = globalThis as unknown as {
  onlineHomePrisma?: PrismaClient;
};

function getNodePrisma(): PrismaClient {
  if (!globalForPrisma.onlineHomePrisma) {
    globalForPrisma.onlineHomePrisma = createPrismaInstance();
  }
  return globalForPrisma.onlineHomePrisma;
}

/**
 * Unified Prisma client that works seamlessly in BOTH:
 * - Node.js (local dev, scripts, seeds): reuses a cached singleton Pool.
 * - Cloudflare Workers (`workerd` + `nodejs_compat`): creates a fresh per-operation
 *   PrismaPg client so TCP sockets never leak across isolated Worker requests.
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = isCloudflareWorkersRuntime()
      ? createPrismaInstance()
      : getNodePrisma();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export default prisma;
