import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");

const staticFiles = [
  "manifest.json",
  "src/content/style.css",
  "src/popup/index.html",
  "src/popup/style.css",
  "src/options/index.html",
  "src/options/style.css",
  "src/offscreen/index.html",
  "src/assets"
];

mkdirSync(distDir, { recursive: true });

for (const relativePath of staticFiles) {
  const sourcePath = path.join(rootDir, relativePath);

  if (!existsSync(sourcePath)) {
    continue;
  }

  const targetRelativePath = relativePath.startsWith("src/")
    ? relativePath.slice(4)
    : relativePath;
  const targetPath = path.join(distDir, targetRelativePath);

  mkdirSync(path.dirname(targetPath), { recursive: true });
  cpSync(sourcePath, targetPath, { recursive: true });
}
