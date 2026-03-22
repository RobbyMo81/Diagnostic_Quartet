import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_DB_PATH, resolveDbPath } from "../src/db/config";

describe("resolveDbPath", () => {
  const originalCwd = process.cwd();
  const origEnv = process.env["DUET_DB_PATH"];
  let testRoot = "";
  let canonicalDbPath = "";

  beforeEach(() => {
    delete process.env["DUET_DB_PATH"];
    testRoot = resolve(tmpdir(), `duet-config-${Date.now()}-${Math.random().toString(16).slice(2)}`);
    mkdirSync(resolve(testRoot, ".Diagnostic_Quartet"), { recursive: true });
    canonicalDbPath = resolve(testRoot, ".Diagnostic_Quartet", "diagnostic_family.db");
    writeFileSync(canonicalDbPath, "", "utf8");
    process.chdir(testRoot);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    if (origEnv !== undefined) {
      process.env["DUET_DB_PATH"] = origEnv;
    } else {
      delete process.env["DUET_DB_PATH"];
    }
  });

  it("resolves canonical DB from .Diagnostic_Quartet ancestry", () => {
    expect(resolveDbPath()).toBe(canonicalDbPath);
  });

  it("accepts matching DUET_DB_PATH override", () => {
    process.env["DUET_DB_PATH"] = canonicalDbPath;
    expect(resolveDbPath()).toBe(canonicalDbPath);
  });

  it("accepts matching --db override", () => {
    expect(resolveDbPath(canonicalDbPath)).toBe(canonicalDbPath);
  });

  it("rejects non-canonical DUET_DB_PATH override", () => {
    process.env["DUET_DB_PATH"] = resolve(testRoot, "other.db");
    expect(() => resolveDbPath()).toThrowError(/Non-canonical DB path rejected/i);
  });

  it("rejects non-canonical --db override", () => {
    const cliPath = resolve(testRoot, "explicit.db");
    expect(() => resolveDbPath(cliPath)).toThrowError(/Non-canonical DB path rejected/i);
  });

  it("DEFAULT_DB_PATH points to the expected relative location", () => {
    expect(DEFAULT_DB_PATH).toMatch(/\.Diagnostic_Quartet.*diagnostic_family\.db$/);
  });
});
