import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE_DIR = path.join(ROOT, "node_modules", ".cache", "fractionlab-tests");
let counter = 0;

/**
 * Carrega um módulo de src/ resolvendo o alias "@/" e devolvendo ESM importável no Node.
 * React fica externo: o bundle é gravado dentro de node_modules/.cache para que os
 * imports "react" e "react/jsx-runtime" resolvam normalmente.
 */
export async function loadSrc(rel) {
  const entry = rel.startsWith(".")
    ? path.resolve(ROOT, rel)
    : path.join(ROOT, "src", rel);
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: "esm",
    platform: "node",
    mainFields: ["module", "main"],
    write: false,
    logLevel: "silent",
    jsx: "automatic",
    alias: { "@": path.join(ROOT, "src") },
    external: [
      "react",
      "react-dom",
      "react-dom/server",
      "react/jsx-runtime",
      "use-sync-external-store",
      "use-sync-external-store/shim",
    ],
  });
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const file = path.join(CACHE_DIR, `mod-${process.pid}-${counter++}.mjs`);
  fs.writeFileSync(file, result.outputFiles[0].text);
  return import(pathToFileURL(file).href);
}

export function makeStorage() {
  const map = new Map();
  return {
    map,
    api: {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
      clear: () => map.clear(),
    },
  };
}

/** Instala um window mínimo com localStorage e sessionStorage em memória. */
export function installBrowserShim() {
  const local = makeStorage();
  const session = makeStorage();
  const events = [];
  globalThis.window = {
    localStorage: local.api,
    sessionStorage: session.api,
    dispatchEvent: (event) => {
      events.push(event.type);
      return true;
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  return { local, session, events };
}