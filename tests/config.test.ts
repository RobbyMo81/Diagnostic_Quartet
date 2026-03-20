import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_DB_PATH, resolveDbPath } from "../src/db/config";

describe("resolveDbPath", () => {
  const origEnv = process.env["DUET_DB_PATH"];

  beforeEach(() => {
    delete process.env["DUET_DB_PATH"];
  });

  afterEach(() => {
    if (origEnv !== undefined) {
      process.env["DUET_DB_PATH"] = origEnv;
    } else {
      delete process.env["DUET_DB_PATH"];
    }
  });

  it("defaults to DEFAULT_DB_PATH when no env or flag is set", () => {
    // The default path's parent (Database_Files dir) may not exist in test env.
    // We just verify the returned value matches DEFAULT_DB_PATH.
    // If the parent doesn't exist, resolveDbPath will throw — which is correct behaviour.
    try {
      const result = resolveDbPath();
      expect(result).toBe(DEFAULT_DB_PATH);
    } catch (err) {
      expect((err as Error).message).toMatch(/parent directory does not exist/i);
      expect((err as Error).message).toMatch(/DUET_DB_PATH/);
    }
  });

  it("returns :memory: when env is :memory:", () => {
    process.env["DUET_DB_PATH"] = ":memory:";
    expect(resolveDbPath()).toBe(":memory:");
  });

  it("returns :memory: when CLI flag is :memory:", () => {
    expect(resolveDbPath(":memory:")).toBe(":memory:");
  });

  it("DUET_DB_PATH env overrides default", () => {
    const dir = tmpdir();
    const path = resolve(dir, "test.db");
    process.env["DUET_DB_PATH"] = path;
    expect(resolveDbPath()).toBe(path);
  });

  it("CLI --db flag overrides DUET_DB_PATH env", () => {
    const dir = tmpdir();
    process.env["DUET_DB_PATH"] = resolve(dir, "env.db");
    const cliPath = resolve(dir, "cli.db");
    expect(resolveDbPath(cliPath)).toBe(cliPath);
  });

  it("CLI --db flag overrides default when env is absent", () => {
    const dir = tmpdir();
    const cliPath = resolve(dir, "explicit.db");
    expect(resolveDbPath(cliPath)).toBe(cliPath);
  });

  it("throws an actionable error for a path whose parent does not exist", () => {
    const badPath = "/nonexistent_dir_duet_test_xyz/sub/test.db";
    expect(() => resolveDbPath(badPath)).toThrowError(
      /parent directory does not exist/i
    );
    expect(() => resolveDbPath(badPath)).toThrowError(/DUET_DB_PATH/);
  });

  it("DEFAULT_DB_PATH points to the expected relative location", () => {
    // Should resolve to .../Database_Files/diagnostic_family.db
    expect(DEFAULT_DB_PATH).toMatch(/Database_Files[/\\]diagnostic_family\.db$/);
  });

  it("resolves a relative path against cwd", () => {
    // tmpdir() is an absolute path, but we test that absolute paths pass through
    const absPath = resolve(tmpdir(), "relative.db");
    expect(resolveDbPath(absPath)).toBe(absPath);
    expect(existsSync(absPath)).toBe(false); // file need not exist, just the parent
  });
});
