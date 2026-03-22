import { mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { TelemetryStorageWatch } from "../src/telemetry/storageWatch";

function createTempDir(): string {
  const dir = join(tmpdir(), `duet-telemetry-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

describe("TelemetryStorageWatch", () => {
  const createdDirs: string[] = [];

  afterEach(() => {
    for (const dir of createdDirs) {
      rmSync(dir, { recursive: true, force: true });
    }
    createdDirs.length = 0;
  });

  it("deletes oldest files first when exceeding max and prunes down to min window", () => {
    const dir = createTempDir();
    createdDirs.push(dir);

    const watch = new TelemetryStorageWatch({
      directory: dir,
      baseName: "duet-events",
      minTotalBytes: 1_000,
      maxTotalBytes: 1_500,
      maxFileBytes: 600,
      watchIntervalMs: 60_000
    });

    const eventPayload = {
      scope: "duet-api",
      level: "info",
      event: "test.event",
      message: "x".repeat(220),
      timestamp: new Date().toISOString()
    };

    for (let i = 0; i < 10; i += 1) {
      watch.write({ ...eventPayload, details: { i } });
    }

    const files = readdirSync(dir)
      .filter((name) => name.startsWith("duet-events-") && name.endsWith(".jsonl"))
      .sort();

    expect(files.length).toBeGreaterThan(0);

    const total = files
      .map((name) => statSync(join(dir, name)).size)
      .reduce((sum, bytes) => sum + bytes, 0);

    expect(total).toBeLessThanOrEqual(1_500);
    expect(total).toBeGreaterThanOrEqual(1_000);

    const indexes = files.map((name) => Number.parseInt(name.slice("duet-events-".length, -".jsonl".length), 10));
    const minIndex = Math.min(...indexes);
    const maxIndex = Math.max(...indexes);
    expect(maxIndex).toBeGreaterThan(minIndex);

    // After retention kicks in, at least one older index is pruned.
    expect(minIndex).toBeGreaterThan(0);
  });

  it("persists state and continues file index on next instance", () => {
    const dir = createTempDir();
    createdDirs.push(dir);

    const first = new TelemetryStorageWatch({
      directory: dir,
      baseName: "duet-events",
      minTotalBytes: 10_000,
      maxTotalBytes: 20_000,
      maxFileBytes: 400,
      watchIntervalMs: 60_000
    });

    first.write({
      scope: "duet-api",
      level: "info",
      event: "first",
      message: "a".repeat(50),
      timestamp: new Date().toISOString()
    });

    first.write({
      scope: "duet-api",
      level: "info",
      event: "second",
      message: "b".repeat(50),
      timestamp: new Date().toISOString()
    });

    const initialStateRaw = readFileSync(join(dir, "duet-events.state.json"), "utf8");
    const initialState = JSON.parse(initialStateRaw) as { currentIndex: number };

    const second = new TelemetryStorageWatch({
      directory: dir,
      baseName: "duet-events",
      minTotalBytes: 10_000,
      maxTotalBytes: 20_000,
      maxFileBytes: 400,
      watchIntervalMs: 60_000
    });

    second.write({
      scope: "duet-api",
      level: "info",
      event: "third",
      message: "c".repeat(50),
      timestamp: new Date().toISOString()
    });

    const files = readdirSync(dir)
      .filter((name) => name.startsWith("duet-events-") && name.endsWith(".jsonl"))
      .sort();

    expect(files.length).toBeGreaterThan(0);

    const stateRaw = readFileSync(join(dir, "duet-events.state.json"), "utf8");
    const state = JSON.parse(stateRaw) as { currentIndex: number };
    expect(state.currentIndex).toBeGreaterThanOrEqual(initialState.currentIndex);
  });
});
