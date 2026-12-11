// Hook PostToolUse (Write|Edit): Prettier + ESLint sobre el archivo tocado.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const IGNORED = [
  "node_modules",
  ".next",
  "references",
  ".playwright-mcp",
  ".playwright-screenshots",
  ".git",
];
const LINTABLE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const COMPACTABLE = /\.(ts|tsx|js|jsx|mjs|cjs|css|json)$/;

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

let filePath;
try {
  filePath = JSON.parse(raw)?.tool_input?.file_path;
} catch {
  process.exit(0);
}
if (!filePath) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const rel = path.relative(root, path.resolve(filePath));
if (rel.startsWith("..") || path.isAbsolute(rel)) process.exit(0);
if (rel.split(path.sep).some((p) => IGNORED.includes(p))) process.exit(0);

const run = (args) =>
  spawnSync("npx", ["--no-install", ...args], {
    cwd: root,
    encoding: "utf8",
    shell: true,
  });

// Quita líneas en blanco y espacios finales: solo queda el código.
if (COMPACTABLE.test(rel)) {
  const abs = path.resolve(root, rel);
  const src = readFileSync(abs, "utf8");
  const out = src
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+$/, ""))
    .filter((l) => l !== "")
    .join("\n");
  if (out + "\n" !== src) writeFileSync(abs, out + "\n");
}

run(["prettier", "--write", "--ignore-unknown", `"${rel}"`]);

if (LINTABLE.test(rel)) {
  const res = run(["eslint", "--fix", `"${rel}"`]);
  if (res.status !== 0) {
    process.stderr.write(
      `ESLint: errores sin autofix en ${rel}\n${res.stdout}${res.stderr}`,
    );
    process.exit(2);
  }
}
process.exit(0);
