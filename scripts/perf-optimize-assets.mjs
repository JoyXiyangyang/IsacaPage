#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const OPTIMIZED_DIR = path.join(PUBLIC_DIR, "optimized");

const COPY_TARGETS = [
  "models/hero/gateway-core.gltf",
  "models/hero/gateway-core.bin",
  "models/hero/gateway-core",
  "models/hero/astronaut-eva-realistic.glb",
  "textures/hero",
  "models/astronaut",
  "models/firewall",
  "models/sence/NightSkyHDRI008_2K_TONEMAPPED.jpg",
  "png",
];

const RASTER_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);

let totalBefore = 0;
let totalAfter = 0;

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function cleanOptimizedDir() {
  fs.rmSync(OPTIMIZED_DIR, { recursive: true, force: true });
  ensureDir(OPTIMIZED_DIR);
}

async function optimizeRasterFile(sourcePath, targetPath) {
  const extension = path.extname(sourcePath).toLowerCase();
  const sourceBuffer = fs.readFileSync(sourcePath);
  totalBefore += sourceBuffer.byteLength;

  let pipeline = sharp(sourceBuffer, {
    animated: false,
    failOn: "none",
  });

  if (extension === ".png") {
    pipeline = pipeline.png({
      compressionLevel: 9,
      effort: 10,
      palette: false,
      progressive: false,
    });
  } else if (extension === ".jpg" || extension === ".jpeg") {
    pipeline = pipeline.jpeg({
      mozjpeg: true,
      progressive: true,
      quality: 96,
    });
  } else if (extension === ".webp") {
    pipeline = pipeline.webp({
      alphaQuality: 100,
      effort: 6,
      quality: 96,
    });
  }

  try {
    const optimizedBuffer = await pipeline.toBuffer();
    fs.writeFileSync(targetPath, optimizedBuffer);
    totalAfter += optimizedBuffer.byteLength;
  } catch {
    fs.copyFileSync(sourcePath, targetPath);
    totalAfter += sourceBuffer.byteLength;
  }
}

async function copyFileWithOptimization(sourcePath, targetPath) {
  ensureDir(path.dirname(targetPath));
  const extension = path.extname(sourcePath).toLowerCase();

  if (extension === ".gltf") {
    const raw = fs.readFileSync(sourcePath, "utf8");
    totalBefore += Buffer.byteLength(raw);
    const minified = JSON.stringify(JSON.parse(raw));
    fs.writeFileSync(targetPath, `${minified}\n`);
    totalAfter += Buffer.byteLength(minified) + 1;
    return;
  }

  if (RASTER_EXTENSIONS.has(extension)) {
    await optimizeRasterFile(sourcePath, targetPath);
    return;
  }

  const buffer = fs.readFileSync(sourcePath);
  totalBefore += buffer.byteLength;
  fs.copyFileSync(sourcePath, targetPath);
  totalAfter += buffer.byteLength;
}

async function copyDirectoryRecursive(sourceDir, targetDir) {
  ensureDir(targetDir);
  const entries = fs.readdirSync(sourceDir, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = path.join(sourceDir, entry.name);
    const targetPath = path.join(targetDir, entry.name);

    if (entry.isDirectory()) {
      await copyDirectoryRecursive(sourcePath, targetPath);
      continue;
    }

    await copyFileWithOptimization(sourcePath, targetPath);
  }
}

async function run() {
  cleanOptimizedDir();

  for (const relativeTarget of COPY_TARGETS) {
    const sourcePath = path.join(PUBLIC_DIR, relativeTarget);
    const targetPath = path.join(OPTIMIZED_DIR, relativeTarget);

    if (!fs.existsSync(sourcePath)) {
      continue;
    }

    const stat = fs.statSync(sourcePath);
    if (stat.isDirectory()) {
      await copyDirectoryRecursive(sourcePath, targetPath);
      continue;
    }

    await copyFileWithOptimization(sourcePath, targetPath);
  }

  const savedBytes = totalBefore - totalAfter;
  const savedPercent = totalBefore > 0 ? ((savedBytes / totalBefore) * 100).toFixed(2) : "0.00";

  console.log("Optimized assets prepared.");
  console.log(`Source bytes: ${totalBefore}`);
  console.log(`Optimized bytes: ${totalAfter}`);
  console.log(`Saved bytes: ${savedBytes} (${savedPercent}%)`);
}

run().catch((error) => {
  console.error("Failed to optimize assets.", error);
  process.exitCode = 1;
});
