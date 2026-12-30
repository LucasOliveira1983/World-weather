// Compila lib/ inteira para os testes (sem dependência nova) e devolve uma função que carrega cada arquivo.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "lib"), out = mkdtempSync(path.join(tmpdir(), "ww-"));

for (const f of readdirSync(src, { recursive: true })) {
  const to = path.join(out, f);
  if (f.endsWith(".json")) { mkdirSync(path.dirname(to), { recursive: true }); cpSync(path.join(src, f), to); }
  if (!f.endsWith(".ts")) continue;
  const js = ts.transpileModule(readFileSync(path.join(src, f), "utf8"), { compilerOptions: { module: "ESNext", target: "ES2022" } }).outputText;
  mkdirSync(path.dirname(to), { recursive: true });
  writeFileSync(to.replace(/\.ts$/, ".mjs"), js.replace(/from "(\.[^"]+)\.json"/g, 'from "$1.json" with { type: "json" }').replace(/from "(\.[^"]+?)(?<!\.json)"/g, 'from "$1.mjs"'));
}
export const load = (f) => import(pathToFileURL(path.join(out, `${f}.mjs`)).href);
