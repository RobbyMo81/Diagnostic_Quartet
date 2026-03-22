type UiTelemetryLevel = "info" | "warn" | "error";

interface UiTelemetryEvent {
  event: string;
  message: string;
  details?: Record<string, unknown>;
  error?: unknown;
}

function normalizeError(error: unknown): Record<string, unknown> | undefined {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack
    };
  }

  if (error === undefined) {
    return undefined;
  }

  return { value: String(error) };
}

function emit(level: UiTelemetryLevel, entry: UiTelemetryEvent): void {
  const payload = {
    scope: "duet-ui",
    level,
    event: entry.event,
    message: entry.message,
    details: entry.details,
    error: normalizeError(entry.error),
    timestamp: new Date().toISOString()
  };

  console[level](JSON.stringify(payload));
}

export function telemetryInfo(entry: UiTelemetryEvent): void {
  emit("info", entry);
}

export function telemetryWarn(entry: UiTelemetryEvent): void {
  emit("warn", entry);
}

export function telemetryError(entry: UiTelemetryEvent): void {
  emit("error", entry);
}
