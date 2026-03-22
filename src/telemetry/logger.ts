type TelemetryLevel = "info" | "warn" | "error";

interface TelemetryEvent {
  event: string;
  message: string;
  requestId?: string;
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

function emit(scope: string, level: TelemetryLevel, entry: TelemetryEvent): void {
  const payload = {
    scope,
    level,
    event: entry.event,
    message: entry.message,
    requestId: entry.requestId,
    details: entry.details,
    error: normalizeError(entry.error),
    timestamp: new Date().toISOString()
  };

  console[level](JSON.stringify(payload));
}

export function createTelemetryLogger(scope: string) {
  return {
    info(entry: TelemetryEvent): void {
      emit(scope, "info", entry);
    },
    warn(entry: TelemetryEvent): void {
      emit(scope, "warn", entry);
    },
    error(entry: TelemetryEvent): void {
      emit(scope, "error", entry);
    }
  };
}
