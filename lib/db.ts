// Connects to the Neon Postgres database. Returns null when no database is set up,
// so the app still works (just without history) on a computer that has no DATABASE_URL.

import type { Sql } from "./history";

let cached: Sql | null = null;

export async function getSql(): Promise<Sql | null> {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  try {
    const { neon } = await import("@neondatabase/serverless");
    cached = neon(url) as unknown as Sql;
    return cached;
  } catch (err) {
    console.error("Could not connect to the database", err);
    return null;
  }
}