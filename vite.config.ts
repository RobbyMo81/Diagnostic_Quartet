import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { ViteDevServer } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { DiagnosticDB } from "./src/db/DiagnosticDB";

const __dirname = dirname(fileURLToPath(import.meta.url));

function duetApiPlugin() {
  return {
    name: "duet-api",
    configureServer(server: ViteDevServer) {
      const dbPath = process.env.DIAGNOSTIC_DB_PATH;
      let db: DiagnosticDB | null = null;

      if (dbPath) {
        db = new DiagnosticDB({ path: dbPath });
        try {
          db.open();
          console.log(`[duet-api] Opened DB: ${dbPath}`);
        } catch (e) {
          console.error("[duet-api] Failed to open DB:", e);
          db = null;
        }
      } else {
        console.warn("[duet-api] DIAGNOSTIC_DB_PATH not set; panels will show empty state.");
      }

      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const url = req.url ?? "";
        if (!url.startsWith("/api/")) { next(); return; }

        const qIdx = url.indexOf("?");
        const pathname = qIdx >= 0 ? url.slice(0, qIdx) : url;
        const params = new URLSearchParams(qIdx >= 0 ? url.slice(qIdx + 1) : "");

        const sendJson = (data: unknown) => {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(data));
        };

        const sendError = (code: number, msg: string) => {
          res.statusCode = code;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: msg }));
        };

        if (!db) {
          sendError(503, "Database not available. Set DIAGNOSTIC_DB_PATH.");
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
          sendError(500, String(e));
        }
      });

      server.httpServer?.once("close", () => { db?.close(); });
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
