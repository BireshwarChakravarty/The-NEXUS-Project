/**
 * Database connection.
 *
 * - DATABASE_URL set  → node-postgres pool (production / staging Postgres).
 * - otherwise         → embedded PGlite (real Postgres compiled to WASM) persisted
 *                       to PGLITE_DIR (default ./.data/pglite). `memory://` gives an
 *                       ephemeral database for tests.
 *
 * Migrations in ./drizzle are applied automatically on first use.
 */
import path from "node:path";
import { mkdirSync } from "node:fs";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

export type DB = NodePgDatabase<typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

type Holder = { db?: Promise<DB> };
const g = globalThis as unknown as { __nexusDb?: Holder };
const holder: Holder = (g.__nexusDb ??= {});

async function connect(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new Pool({ connectionString: url, max: 10 });
    const db = drizzle(pool, { schema });
    await migrate(db, { migrationsFolder: MIGRATIONS });
    return db;
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  if (!dir.startsWith("memory://")) mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  // Both drivers expose the same query-builder surface for our schema.
  return db as unknown as DB;
}

export function getDb(): Promise<DB> {
  holder.db ??= connect().catch((err) => {
    holder.db = undefined;
    throw err;
  });
  return holder.db;
}

/** Tests only: drop the cached connection so the next getDb() starts fresh. */
export function resetDbForTests() {
  holder.db = undefined;
}

export { schema };
