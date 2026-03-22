import { spawn } from "node:child_process";
import { resolveDbPath } from "./db/config.js";

function printUsage(): void {
  console.log(
    "Usage: duet open [--db <path>]\n" +
      "  --db <path>  Optional validation input; must equal the canonical workspace DB path"
  );
}

function parseArgs(argv: string[]): { command: string | undefined; dbFlag: string | undefined } {
  let command: string | undefined;
  let dbFlag: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--db" && argv[i + 1]) {
      dbFlag = argv[++i];
    } else if (!command && argv[i] && !argv[i]!.startsWith("--")) {
      command = argv[i];
    }
  }

  return { command, dbFlag };
}

function main(argv: string[]): void {
  const { command, dbFlag } = parseArgs(argv);

  if (command !== "open") {
    printUsage();
    process.exitCode = 1;
    return;
  }

  let resolvedDbPath: string;
  try {
    resolvedDbPath = resolveDbPath(dbFlag);
  } catch (err) {
    console.error((err as Error).message);
    process.exitCode = 1;
    return;
  }

  const child = spawn(
    "npx",
    ["vite", "--config", "vite.config.ts", "--open"],
    {
      stdio: "inherit",
      shell: true,
      env: {
        ...process.env,
        DIAGNOSTIC_DB_PATH: resolvedDbPath
      }
    }
  );

  child.on("exit", (code) => {
    process.exitCode = code ?? 0;
  });
}

main(process.argv.slice(2));
