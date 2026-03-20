import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
const watchMode = process.argv.includes("--watch");

const entryPoints = [
  "src/background/index.ts",
  "src/content/index.ts",
  "src/popup/index.ts",
  "src/options/index.ts",
  "src/offscreen/index.ts"
]
  .map((entry) => path.join(rootDir, entry))
  .filter((entry) => existsSync(entry));

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

const buildOptions = {
  absWorkingDir: rootDir,
  bundle: true,
  entryPoints,
  format: "esm",
  logLevel: "info",
  outbase: "src",
  outdir: distDir,
  platform: "browser",
  sourcemap: true,
  target: ["chrome146"]
};

if (watchMode) {
  const ctx = await esbuild.context(buildOptions);
  await ctx.watch();
  console.log("Watching extension entry points...");
} else if (entryPoints.length > 0) {
  await esbuild.build(buildOptions);
} else {
  console.log("No TypeScript entry points found yet; created dist directory only.");
}
