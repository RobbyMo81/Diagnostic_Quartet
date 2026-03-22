import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync
} from "node:fs";
import { basename, extname, join } from "node:path";

const MB = 1024 * 1024;

interface StorageWatchState {
  currentIndex: number;
}

export interface TelemetryStorageWatchOptions {
  directory: string;
  baseName?: string;
  minTotalBytes?: number;
  maxTotalBytes?: number;
  maxFileBytes?: number;
  stateFileName?: string;
  watchIntervalMs?: number;
}

interface TelemetryLogFile {
  path: string;
  index: number;
  size: number;
}

export class TelemetryStorageWatch {
  private readonly directory: string;
  private readonly baseName: string;
  private readonly minTotalBytes: number;
  private readonly maxTotalBytes: number;
  private readonly maxFileBytes: number;
  private readonly stateFilePath: string;
  private readonly watchIntervalMs: number;

  private stateLoaded = false;
  private currentIndex = 0;
  private timer: NodeJS.Timeout | null = null;

  public constructor(options: TelemetryStorageWatchOptions) {
    this.directory = options.directory;
    this.baseName = options.baseName ?? "duet-events";
    this.minTotalBytes = options.minTotalBytes ?? 100 * MB;
    this.maxTotalBytes = options.maxTotalBytes ?? 150 * MB;
    this.maxFileBytes = options.maxFileBytes ?? 25 * MB;
    this.watchIntervalMs = options.watchIntervalMs ?? 5_000;

    if (this.minTotalBytes <= 0 || this.maxTotalBytes <= 0 || this.maxFileBytes <= 0) {
      throw new Error("Telemetry storage thresholds must be positive numbers");
    }
    if (this.minTotalBytes >= this.maxTotalBytes) {
      throw new Error("minTotalBytes must be less than maxTotalBytes");
    }

    const stateFileName = options.stateFileName ?? `${this.baseName}.state.json`;
    this.stateFilePath = join(this.directory, stateFileName);
  }

  public write(payload: unknown): void {
    this.initializeIfNeeded();

    const line = `${JSON.stringify(payload)}\n`;
    const lineBytes = Buffer.byteLength(line, "utf8");
    this.ensureCurrentFile(lineBytes);

    appendFileSync(this.currentLogFilePath(), line, "utf8");
    this.enforceRetentionWindow();
  }

  public startWatch(): void {
    this.initializeIfNeeded();
    if (this.timer) {
      return;
    }

    this.timer = setInterval(() => {
      this.enforceRetentionWindow();
    }, this.watchIntervalMs);
  }

  public stopWatch(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private initializeIfNeeded(): void {
    if (this.stateLoaded) {
      return;
    }

    mkdirSync(this.directory, { recursive: true });
    this.loadState();
    this.stateLoaded = true;
  }

  private loadState(): void {
    if (existsSync(this.stateFilePath)) {
      try {
        const parsed = JSON.parse(readFileSync(this.stateFilePath, "utf8")) as StorageWatchState;
        if (Number.isInteger(parsed.currentIndex) && parsed.currentIndex >= 0) {
          this.currentIndex = parsed.currentIndex;
          return;
        }
      } catch {
        // fall through to rebuilding state from files
      }
    }

    const files = this.readLogFiles();
    this.currentIndex = files.length > 0 ? files[files.length - 1].index : 0;
    this.persistState();
  }

  private persistState(): void {
    writeFileSync(
      this.stateFilePath,
      JSON.stringify({ currentIndex: this.currentIndex }, null, 2),
      "utf8"
    );
  }

  private ensureCurrentFile(incomingBytes: number): void {
    const currentPath = this.currentLogFilePath();
    const currentSize = existsSync(currentPath) ? statSync(currentPath).size : 0;
    if (currentSize > 0 && currentSize + incomingBytes > this.maxFileBytes) {
      this.currentIndex += 1;
      this.persistState();
    }
  }

  private currentLogFilePath(): string {
    return join(this.directory, `${this.baseName}-${String(this.currentIndex).padStart(6, "0")}.jsonl`);
  }

  private readLogFiles(): TelemetryLogFile[] {
    if (!existsSync(this.directory)) {
      return [];
    }

    const prefix = `${this.baseName}-`;
    return readdirSync(this.directory)
      .filter((name) => name.startsWith(prefix) && extname(name) === ".jsonl")
      .map((name) => {
        const indexPart = basename(name, ".jsonl").slice(prefix.length);
        const index = Number.parseInt(indexPart, 10);
        if (!Number.isInteger(index)) {
          return null;
        }
        const filePath = join(this.directory, name);
        return {
          path: filePath,
          index,
          size: statSync(filePath).size
        } as TelemetryLogFile;
      })
      .filter((f): f is TelemetryLogFile => f !== null)
      .sort((a, b) => a.index - b.index);
  }

  private enforceRetentionWindow(): void {
    const files = this.readLogFiles();
    let total = files.reduce((acc, file) => acc + file.size, 0);
    if (total <= this.maxTotalBytes) {
      return;
    }

    const currentPath = this.currentLogFilePath();
    for (const file of files) {
      if (total <= this.minTotalBytes) {
        break;
      }
      if (file.path === currentPath) {
        continue;
      }

      rmSync(file.path, { force: true });
      total -= file.size;
    }

    if (total <= this.maxTotalBytes) {
      return;
    }

    // If current file alone still violates max, continue pruning oldest-first,
    // including current as a last resort to keep total <= maxTotalBytes.
    let remaining = this.readLogFiles();
    total = remaining.reduce((acc, file) => acc + file.size, 0);

    for (const file of remaining) {
      if (total <= this.maxTotalBytes) {
        break;
      }

      rmSync(file.path, { force: true });
      total -= file.size;

      if (file.path === currentPath) {
        this.currentIndex += 1;
        this.persistState();
      }
    }
  }
}
