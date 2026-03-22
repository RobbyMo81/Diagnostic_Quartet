import { existsSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Absolute path to the Diagnostic_Duet package root. */
const DUET_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** Default DB path: ../.Diagnostic_Quartet/diagnostic_family.db relative to Duet root. */
export const DEFAULT_DB_PATH = resolve(
  DUET_ROOT,
  "../.Diagnostic_Quartet/diagnostic_family.db"
);

function discoverCanonicalDbPath(startDir: string): string | undefined {
  const resolvedStart = isAbsolute(startDir) ? startDir : resolve(process.cwd(), startDir);
  let current = resolvedStart;

  while (true) {
    const candidate = resolve(current, ".Diagnostic_Quartet", "diagnostic_family.db");
    if (existsSync(candidate)) {
      return candidate;
    }

    const parent = dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }
}

/**
 * Resolve the canonical SQLite DB path for the Diagnostic Family workspace.
 *
 * The family contract allows exactly one runtime DB location:
 *   <workspace>/.Diagnostic_Quartet/diagnostic_family.db
 *
 * For compatibility, callers may still pass a path or set DUET_DB_PATH,
 * but any non-canonical value is rejected.
 *
 * Throws with a clear, actionable message if no canonical workspace DB can be
 * discovered from the current working directory ancestry.
 */
export function resolveDbPath(cliFlag?: string): string {
  const canonical = discoverCanonicalDbPath(process.cwd()) ??
    (existsSync(DEFAULT_DB_PATH) ? DEFAULT_DB_PATH : undefined);

  if (!canonical) {
    throw new Error(
      "Canonical DB resolution failed: could not find .Diagnostic_Quartet/diagnostic_family.db from current directory ancestry.\n" +
        `  Current dir: ${process.cwd()}\n` +
        "  Fix: initialize the workspace DB in .Diagnostic_Quartet first (quartet_init.sh)."
    );
  }

  const overrideRaw = cliFlag ?? process.env["DUET_DB_PATH"];
  if (overrideRaw) {
    const overrideResolved = isAbsolute(overrideRaw)
      ? overrideRaw
      : resolve(process.cwd(), overrideRaw);
    if (overrideResolved !== canonical) {
      throw new Error(
        "Non-canonical DB path rejected.\n" +
          `  Provided path : ${overrideResolved}\n` +
          `  Canonical path: ${canonical}\n` +
          "  Fix: use the workspace DB at .Diagnostic_Quartet/diagnostic_family.db."
      );
    }
  }

  return canonical;
}
