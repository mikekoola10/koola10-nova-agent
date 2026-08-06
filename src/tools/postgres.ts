import { neon } from "@neondatabase/serverless";
import type { NovaConfig } from "../config.js";

/**
 * Postgres connector — run SQL against the Neon Postgres database.
 *
 * Enabled by setting DATABASE_URL (a Neon connection string). Statements are
 * executed via the Neon serverless driver over HTTP. Returns the result rows
 * as JSON, or the affected-row count for non-SELECT statements.
 */
export async function postgresQuery(
  config: NovaConfig,
  query: string,
  params: (string | number | boolean | null)[] = []
): Promise<string> {
  if (!config.databaseUrl) {
    return "ERROR: postgres tool is not configured — set DATABASE_URL (Neon connection string) in .env to enable it.";
  }
  const q = query.trim();
  if (!q) return "ERROR: query is required.";
  try {
    const sql = neon(config.databaseUrl);
    const result = await sql.query(q, params);
    const rows = result as unknown as Record<string, unknown>[];
    let out: string;
    if (Array.isArray(rows)) {
      out = JSON.stringify(rows, null, 2);
    } else {
      out = JSON.stringify(result, null, 2);
    }
    if (out === "[]" || out === "null" || out === "{}") {
      out = `query ok (no rows returned)`;
    }
    return out.length > config.maxToolOutputChars
      ? `${out.slice(0, config.maxToolOutputChars)}\n… (truncated ${out.length - config.maxToolOutputChars} chars)`
      : out;
  } catch (err) {
    return `ERROR: ${(err as Error).message}`;
  }
}
