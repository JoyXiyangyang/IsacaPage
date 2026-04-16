#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const OPTIMIZED_DIR = path.join(PUBLIC_DIR, "optimized");

const REPORT_ROOTS = [
  { label: "public/models", dir: path.join(PUBLIC_DIR, "models") },
  { label: "public/png", dir: path.join(PUBLIC_DIR, "png") },
  { label: "public/optimized", dir: OPTIMIZED_DIR },
];

function collectFiles(dirPath, bucket = []) {
  if (!fs.existsSync(dirPath)) {
    return bucket;
  }

  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, bucket);
      continue;
    }

    const stat = fs.statSync(fullPath);
    bucket.push({
      fullPath,
      sizeBytes: stat.size,
      sizeMb: Math.round((stat.size / 1024 / 1024) * 100) / 100,
    });
  }

  return bucket;
}

function formatRootSummary(label, dir) {
  const files = collectFiles(dir);
  const totalBytes = files.reduce((sum, file) => {
    return sum + file.sizeBytes;
  }, 0);
  const totalMb = Math.round((totalBytes / 1024 / 1024) * 100) / 100;

  console.log(`\n[${label}]`);
  console.log(`Files: ${files.length}`);
  console.log(`Total MB: ${totalMb}`);

  files
    .sort((left, right) => right.sizeBytes - left.sizeBytes)
    .slice(0, 12)
    .forEach((file) => {
      console.log(`${file.sizeMb.toFixed(2)} MB  ${path.relative(ROOT, file.fullPath)}`);
    });
}

for (const root of REPORT_ROOTS) {
  formatRootSummary(root.label, root.dir);
}
