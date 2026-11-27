import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool as PgPool } from "pg";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
}

/**
 * Neon in production (any *.neon.tech URL), plain Postgres for local
 * development and tests. Both speak the same Postgres dialect.
 */
function createDb() {
  if (/\.neon\.tech/.test(url!)) {
    return drizzleNeon(new NeonPool({ connectionString: url }), { schema });
  }
  return drizzlePg(new PgPool({ connectionString: url }), {
    schema,
  }) as unknown as ReturnType<typeof drizzleNeon<typeof schema>>;
}

const globalForDb = globalThis as unknown as { db?: ReturnType<typeof createDb> };
export const db = globalForDb.db ?? createDb();
if (process.env.NODE_ENV !== "production") globalForDb.db = db;

export { schema };
