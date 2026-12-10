/**
 * Applies prisma/sql/realtime.sql to the Supabase database.
 * Run after `npm run db:push`:  npm run db:realtime
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { Client } from "pg";

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

if (!url) {
  console.error("DIRECT_URL (or DATABASE_URL) is not set. Fill in .env first.");
  process.exit(1);
}

const sql = readFileSync(join(process.cwd(), "prisma", "sql", "realtime.sql"), "utf8");

const client = new Client({
  connectionString: url,
  ssl: url.includes("localhost") ? undefined : { rejectUnauthorized: false },
});

async function main() {
  await client.connect();
  await client.query(sql);
  console.log("Supabase Realtime is wired up (RLS policy + publication).");
}

main()
  .catch((error) => {
    console.error("Failed to apply Realtime SQL:", error.message);
    process.exit(1);
  })
  .finally(async () => {
    await client.end();
  });
