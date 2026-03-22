import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import type { ViteDevServer } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { DiagnosticDB } from "./src/db/DiagnosticDB";
import { resolveDbPath } from "./src/db/config";
import { createTelemetryLogger } from "./src/telemetry/logger";

const __dirname = dirname(fileURLToPath(import.meta.url));

function duetApiPlugin() {
  const logger = createTelemetryLogger("duet-api");

  return {
    name: "duet-api",
    configureServer(server: ViteDevServer) {
      let dbPath: string | undefined;
      let db: DiagnosticDB | null = null;

      try {
        dbPath = resolveDbPath(process.env.DIAGNOSTIC_DB_PATH);
      } catch (e) {
        logger.warn({
          event: "db.path.missing",
          message: "Canonical workspace DB not resolvable; panels will show empty state",
          error: e
        });
      }

      if (dbPath) {
        db = new DiagnosticDB({ path: dbPath });
        try {
          db.open();
          logger.info({
            event: "db.open",
            message: "Opened database",
            details: { dbPath }
          });
        } catch (e) {
          logger.error({
            event: "db.open.failed",
            message: "Failed to open database",
            details: { dbPath },
            error: e
          });
          db = null;
        }
      }

      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const url = req.url ?? "";
        if (!url.startsWith("/api/")) { next(); return; }

        const requestId = req.headers["x-request-id"]?.toString() ?? randomUUID();
        const start = Date.now();

        const qIdx = url.indexOf("?");
        const pathname = qIdx >= 0 ? url.slice(0, qIdx) : url;
        const params = new URLSearchParams(qIdx >= 0 ? url.slice(qIdx + 1) : "");

        logger.info({
          event: "api.request",
          message: "Incoming API request",
          requestId,
          details: {
            method: req.method,
            pathname
          }
        });

        const sendJson = (data: unknown) => {
          const durationMs = Date.now() - start;
          res.setHeader("X-Request-Id", requestId);
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(data));
          logger.info({
            event: "api.response",
            message: "API request completed",
            requestId,
            details: {
              method: req.method,
              pathname,
              statusCode: res.statusCode || 200,
              durationMs
            }
          });
        };

        const sendError = (code: number, msg: string) => {
          const durationMs = Date.now() - start;
          res.statusCode = code;
          res.setHeader("X-Request-Id", requestId);
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: msg }));
          logger.warn({
            event: "api.response.error",
            message: "API request failed",
            requestId,
            details: {
              method: req.method,
              pathname,
              statusCode: code,
              durationMs,
              errorMessage: msg
            }
          });
        };

        if (!db) {
          sendError(503, "Database not available. Ensure .Diagnostic_Quartet/diagnostic_family.db exists.");
          return;
        }

        try {
          let m: RegExpExecArray | null;

          if (pathname === "/api/runs" && req.method === "GET") {
            const host = params.get("host") || undefined;
            sendJson(db.listRuns(host));
            return;
          }

          if ((m = /^\/api\/runs\/([^/]+)\/artifacts$/.exec(pathname)) && req.method === "GET") {
            sendJson(db.getArtifacts(m[1]));
            return;
          }

          if ((m = /^\/api\/runs\/([^/]+)\/findings$/.exec(pathname)) && req.method === "GET") {
            sendJson(db.getFindings(m[1]));
            return;
          }

          if (pathname === "/api/drift" && req.method === "GET") {
            sendJson(db.getDriftHistory(params.get("host") ?? ""));
            return;
          }

          if ((m = /^\/api\/runs\/([^/]+)\/tokens$/.exec(pathname)) && req.method === "GET") {
            sendJson(db.getTokenLedger(m[1]));
            return;
          }

          if (pathname === "/api/token-trend" && req.method === "GET") {
            const days = parseInt(params.get("days") ?? "7", 10);
            sendJson(db.getTokenTrend(Number.isNaN(days) ? 7 : days));
            return;
          }

          if ((m = /^\/api\/runs\/([^/]+)\/journal$/.exec(pathname)) && req.method === "GET") {
            sendJson(db.getJournalEntries(m[1]));
            return;
          }

          sendError(404, "Not found");
        } catch (e) {
          logger.error({
            event: "api.unhandled",
            message: "Unhandled API exception",
            requestId,
            details: {
              method: req.method,
              pathname
            },
            error: e
          });
          sendError(500, String(e));
        }
      });

      server.httpServer?.once("close", () => {
        db?.close();
        logger.info({
          event: "server.close",
          message: "Vite API server closed"
        });
      });
    }
  };
}

export default defineConfig({
  root: join(__dirname, "src/ui"),
  server: { fs: { allow: [__dirname] } },
  resolve: {
    alias: {
      "@db": join(__dirname, "src/db"),
      "@ui": join(__dirname, "src/ui")
    }
  },
  plugins: [duetApiPlugin()]
});
