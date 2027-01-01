import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & { __tacticaDb?: NodePgDatabase };

/** Returns null when no DATABASE_URL is configured, so callers can degrade explicitly. */
export function getDb(): NodePgDatabase | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  globalForDb.__tacticaDb ??= drizzle(new Pool({ connectionString: url, max: 3 }));
  return globalForDb.__tacticaDb;
}
