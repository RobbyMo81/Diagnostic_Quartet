type TelemetryLevel = "info" | "warn" | "error";

interface TelemetryEvent {
  event: string;
  message: string;
  requestId?: string;
  details?: Record<string, unknown>;
  error?: unknown;
}

export interface TelemetryPayload {
  scope: string;
  level: TelemetryLevel;
  event: string;
  message: string;
  requestId?: string;
  details?: Record<string, unknown>;
  error?: Record<string, unknown>;
  timestamp: string;
}

interface TelemetryLoggerOptions {
  sink?: (payload: TelemetryPayload) => void;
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

function emit(
  scope: string,
  level: TelemetryLevel,
  entry: TelemetryEvent,
  options?: TelemetryLoggerOptions
): void {
  const payload: TelemetryPayload = {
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

  if (options?.sink) {
    try {
      options.sink(payload);
    } catch (sinkError) {
      console.warn(
        JSON.stringify({
          scope,
          level: "warn",
          event: "telemetry.sink.failed",
          message: "Failed to write telemetry payload to sink",
          error: normalizeError(sinkError),
          timestamp: new Date().toISOString()
        })
      );
    }
  }
}

export function createTelemetryLogger(scope: string, options?: TelemetryLoggerOptions) {
  return {
    info(entry: TelemetryEvent): void {
      emit(scope, "info", entry, options);
    },
    warn(entry: TelemetryEvent): void {
      emit(scope, "warn", entry, options);
    },
    error(entry: TelemetryEvent): void {
      emit(scope, "error", entry, options);
    }
  };
}
