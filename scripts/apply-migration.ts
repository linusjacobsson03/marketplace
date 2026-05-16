/**
 * Liten helper för att applicera en SQL-migration via Supabase service-role.
 *
 * Kräver att en RPC `exec_sql(query text)` finns i din DB:
 *
 *   create or replace function public.exec_sql(query text)
 *   returns void language plpgsql security definer as $$
 *   begin execute query; end $$;
 *
 * Om RPC saknas — kör SQL-filen direkt i Supabase SQL editor istället.
 */
import { config as loadEnv } from "dotenv";
import path from "node:path";
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

loadEnv({ path: path.resolve(process.cwd(), ".env.local") });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!url || !key) {
  console.error("Saknar SUPABASE_URL eller service-key");
  process.exit(1);
}

const file = process.argv[2];
if (!file) {
  console.error("Användning: npm run migrate -- <path-to-sql>");
  process.exit(1);
}

const sql = fs.readFileSync(path.resolve(file), "utf-8");
const supabase = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  const { error } = await supabase.rpc("exec_sql", { query: sql });
  if (error) {
    console.error("Misslyckades:", error.message);
    console.error("\nKör SQL:en manuellt i Supabase SQL editor istället.");
    process.exit(1);
  }
  console.log("✓ Migration applicerad");
}
main();
