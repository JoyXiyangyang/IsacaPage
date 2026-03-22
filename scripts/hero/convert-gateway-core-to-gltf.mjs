#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, "..", "..");
const DEFAULT_INPUT = path.join(ROOT, "public", "models", "hero", "gateway-core.glb");
const DEFAULT_OUTPUT_DIR = path.join(ROOT, "public", "models", "hero");
const DEFAULT_GLTF_NAME = "gateway-core.gltf";
const DEFAULT_BIN_NAME = "gateway-core.bin";
const DEFAULT_TEXTURE_DIR_NAME = "gateway-core";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 1) {
  const current = process.argv[index];
  if (!current.startsWith("--")) {
    continue;
  }

  const next = process.argv[index + 1];
  if (!next || next.startsWith("--")) {
    args.set(current, true);
    continue;
  }

  args.set(current, next);
  index += 1;
}

const inputPath = path.resolve(String(args.get("--input") || DEFAULT_INPUT));
const outputDir = path.resolve(String(args.get("--output-dir") || DEFAULT_OUTPUT_DIR));
const gltfName = String(args.get("--gltf-name") || DEFAULT_GLTF_NAME);
const binName = String(args.get("--bin-name") || DEFAULT_BIN_NAME);
const textureDirName = String(args.get("--texture-dir") || DEFAULT_TEXTURE_DIR_NAME);

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function parseGlb(buffer) {
  const magic = buffer.toString("utf8", 0, 4);
  if (magic !== "glTF") {
    throw new Error(`Unsupported file magic: ${magic}`);
  }

  const version = buffer.readUInt32LE(4);
  if (version !== 2) {
    throw new Error(`Unsupported GLB version: ${version}`);
  }

  const length = buffer.readUInt32LE(8);
  if (length !== buffer.length) {
    throw new Error(`Invalid GLB length. Header=${length}, actual=${buffer.length}`);
  }

  let offset = 12;
  let json = null;
  let binChunk = null;

  while (offset < buffer.length) {
    const chunkLength = buffer.readUInt32LE(offset);
    offset += 4;
    const chunkType = buffer.toString("utf8", offset, offset + 4);
    offset += 4;
    const chunkData = buffer.subarray(offset, offset + chunkLength);
    offset += chunkLength;

    if (chunkType === "JSON") {
      json = JSON.parse(chunkData.toString("utf8"));
    } else if (chunkType.startsWith("BIN")) {
      binChunk = chunkData;
    }
  }

  if (!json || !binChunk) {
    throw new Error("GLB is missing JSON or BIN chunk.");
  }

  return { json, binChunk };
}

function extensionForMimeType(mimeType, fallbackName) {
  if (mimeType === "image/png") {
    return ".png";
  }
  if (mimeType === "image/jpeg") {
    return ".jpg";
  }
  if (mimeType === "image/webp") {
    return ".webp";
  }

  const parsed = path.extname(fallbackName || "");
  return parsed || ".bin";
}

function sanitizeBaseName(name, index) {
  const base = (name || `image-${index}`)
    .replace(/\.[A-Za-z0-9]+$/u, "")
    .replace(/[^A-Za-z0-9_-]+/gu, "-")
    .replace(/-+/gu, "-")
    .replace(/^-|-$/gu, "");
  return base || `image-${index}`;
}

function align4(value) {
  return (value + 3) & ~3;
}

function remapBufferViewReferences(node, bufferViewMap) {
  if (!node || typeof node !== "object") {
    return;
  }

  if (Array.isArray(node)) {
    node.forEach((item) => remapBufferViewReferences(item, bufferViewMap));
    return;
  }

  for (const [key, value] of Object.entries(node)) {
    if (key === "bufferView" && typeof value === "number") {
      if (!bufferViewMap.has(value)) {
        throw new Error(`Missing remap for bufferView index ${value}`);
      }
      node[key] = bufferViewMap.get(value);
      continue;
    }

    remapBufferViewReferences(value, bufferViewMap);
  }
}

function collectBufferViewUsage(node, collector = []) {
  if (!node || typeof node !== "object") {
    return collector;
  }

  if (Array.isArray(node)) {
    node.forEach((item) => collectBufferViewUsage(item, collector));
    return collector;
  }

  for (const [key, value] of Object.entries(node)) {
    if (key === "bufferView" && typeof value === "number") {
      collector.push(value);
      continue;
    }

    collectBufferViewUsage(value, collector);
  }

  return collector;
}

if (!fs.existsSync(inputPath)) {
  throw new Error(
    `Input GLB does not exist: ${inputPath}. The runtime repo no longer keeps gateway-core.glb after conversion; pass --input with a fresh NASA source download if you need to regenerate the split assets.`,
  );
}

const glbBuffer = fs.readFileSync(inputPath);
const { json, binChunk } = parseGlb(glbBuffer);
const images = json.images || [];
const originalBufferViews = json.bufferViews || [];
const originalImageBufferViewIndices = new Set(
  images
    .map((image) => image.bufferView)
    .filter((value) => typeof value === "number"),
);

const outputTextureDir = path.join(outputDir, textureDirName);
ensureDir(outputDir);
fs.rmSync(outputTextureDir, { recursive: true, force: true });
ensureDir(outputTextureDir);
fs.rmSync(path.join(outputDir, gltfName), { force: true });
fs.rmSync(path.join(outputDir, binName), { force: true });

const usedTextureNames = new Set();
for (let index = 0; index < images.length; index += 1) {
  const image = images[index];
  if (typeof image.bufferView !== "number") {
    continue;
  }

  const bufferView = originalBufferViews[image.bufferView];
  if (!bufferView) {
    throw new Error(`Image ${index} references missing bufferView ${image.bufferView}`);
  }

  const baseName = sanitizeBaseName(image.name, index);
  const extension = extensionForMimeType(image.mimeType, image.uri || image.name || "");
  let fileName = `${baseName}${extension}`;
  let dedupeIndex = 1;
  while (usedTextureNames.has(fileName.toLowerCase())) {
    fileName = `${baseName}-${dedupeIndex}${extension}`;
    dedupeIndex += 1;
  }
  usedTextureNames.add(fileName.toLowerCase());

  const byteOffset = bufferView.byteOffset || 0;
  const imageBytes = binChunk.subarray(byteOffset, byteOffset + bufferView.byteLength);
  fs.writeFileSync(path.join(outputTextureDir, fileName), imageBytes);

  delete image.bufferView;
  image.uri = `${textureDirName}/${fileName}`.replace(/\\/gu, "/");
}

const nonImageBufferViews = [];
const bufferViewMap = new Map();
const binParts = [];
let currentOffset = 0;

for (let index = 0; index < originalBufferViews.length; index += 1) {
  if (originalImageBufferViewIndices.has(index)) {
    continue;
  }

  const original = originalBufferViews[index];
  const alignedOffset = align4(currentOffset);
  if (alignedOffset > currentOffset) {
    binParts.push(Buffer.alloc(alignedOffset - currentOffset));
    currentOffset = alignedOffset;
  }

  const byteOffset = original.byteOffset || 0;
  const slice = binChunk.subarray(byteOffset, byteOffset + original.byteLength);
  binParts.push(slice);

  const remapped = {
    ...original,
    buffer: 0,
    byteOffset: currentOffset,
  };
  bufferViewMap.set(index, nonImageBufferViews.length);
  nonImageBufferViews.push(remapped);
  currentOffset += original.byteLength;
}

json.bufferViews = nonImageBufferViews;
json.buffers = [{ byteLength: currentOffset, uri: binName }];

remapBufferViewReferences(json.accessors, bufferViewMap);
remapBufferViewReferences(json.meshes, bufferViewMap);
remapBufferViewReferences(json.animations, bufferViewMap);
remapBufferViewReferences(json.skins, bufferViewMap);
remapBufferViewReferences(json.extensions, bufferViewMap);

const leftoverBufferViews = collectBufferViewUsage(json).filter((value) => typeof value === "number");
for (const index of leftoverBufferViews) {
  if (index < 0 || index >= json.bufferViews.length) {
    throw new Error(`Invalid remapped bufferView index ${index}`);
  }
}

const outputBinPath = path.join(outputDir, binName);
const outputGltfPath = path.join(outputDir, gltfName);
const mergedBin = Buffer.concat(binParts, currentOffset);
fs.writeFileSync(outputBinPath, mergedBin);
fs.writeFileSync(outputGltfPath, `${JSON.stringify(json, null, 2)}\n`);

const outputFiles = [
  outputGltfPath,
  outputBinPath,
  ...fs.readdirSync(outputTextureDir).map((fileName) => path.join(outputTextureDir, fileName)),
].map((filePath) => ({
  filePath,
  bytes: fs.statSync(filePath).size,
}));

const maxFile = outputFiles.reduce(
  (largest, current) => (current.bytes > largest.bytes ? current : largest),
  outputFiles[0],
);

console.log(
  JSON.stringify(
    {
      inputPath,
      inputBytes: glbBuffer.length,
      outputFiles: outputFiles.map((entry) => ({
        path: path.relative(ROOT, entry.filePath).replace(/\\/gu, "/"),
        bytes: entry.bytes,
      })),
      maxOutputFile: {
        path: path.relative(ROOT, maxFile.filePath).replace(/\\/gu, "/"),
        bytes: maxFile.bytes,
      },
    },
    null,
    2,
  ),
);

