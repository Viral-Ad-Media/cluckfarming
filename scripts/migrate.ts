/**
 * Applies the SQL migrations in ./drizzle to DATABASE_URL. Runs before every
 * `npm run build`, so a fresh database (e.g. a new Vercel/Neon project) gets
 * its tables before pages are prerendered. Already-applied migrations are
 * skipped, so this is safe to run repeatedly.
 *
 *   npm run db:migrate
 */
import { config } from "dotenv";

config({ path: ".env.local" });
config();

async function main() {
  if (!process.env.DATABASE_URL) {
    console.warn("DATABASE_URL is not set; skipping migrations.");
    return;
  }
  const { db } = await import("../src/db");
  const folder = "./drizzle";

  if (/\.neon\.tech/.test(process.env.DATABASE_URL)) {
    const { migrate } = await import("drizzle-orm/neon-serverless/migrator");
    await migrate(db, { migrationsFolder: folder });
  } else {
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    // Same Postgres dialect; the client type differs only in name.
    await migrate(db as never, { migrationsFolder: folder });
  }
  console.log("Database migrations applied.");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
