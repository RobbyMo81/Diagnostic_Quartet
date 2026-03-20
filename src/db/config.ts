import { existsSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Absolute path to the Diagnostic_Duet package root. */
const DUET_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** Default DB path: ../Database_Files/diagnostic_family.db relative to Duet root. */
export const DEFAULT_DB_PATH = resolve(
  DUET_ROOT,
  "../Database_Files/diagnostic_family.db"
);

/**
 * Resolve the SQLite DB path using the priority chain:
 *   1. `cliFlag` (--db argument) — highest priority
 *   2. `DUET_DB_PATH` environment variable
 *   3. DEFAULT_DB_PATH relative to Diagnostic_Duet root
 *
 * Throws with a clear, actionable message if the resolved parent directory
 * does not exist (special value ":memory:" is always accepted).
 */
export function resolveDbPath(cliFlag?: string): string {
  const raw =
    cliFlag ??
    process.env["DUET_DB_PATH"] ??
    DEFAULT_DB_PATH;

  if (raw === ":memory:") {
    return ":memory:";
  }

  const resolved = isAbsolute(raw) ? raw : resolve(process.cwd(), raw);
  const parent = dirname(resolved);

  if (!existsSync(parent)) {
    throw new Error(
      `DB path resolution failed: parent directory does not exist.\n` +
        `  Resolved path : ${resolved}\n` +
        `  Parent dir    : ${parent}\n` +
        `  Fix: create the directory or set DUET_DB_PATH / --db to a valid path.`
    );
  }

  return resolved;
}
