#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

function printUsage() {
  console.log(`Usage:
  node .codex/skills/portfolio-pages-publisher/scripts/export-pages-site.mjs \\
    --version <id|label|alias> [--source-root <dir>] [--out <dir>] [--site-url <url>] [--base-path <path>]`);
}

function parseArgs(argv) {
  const parsed = {
    out: "site",
    basePath: "/",
    sourceRoot: "prototypes",
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (!token.startsWith("--")) {
      throw new Error(`Unexpected argument: ${token}`);
    }

    const key = token.slice(2);
    const value = argv[index + 1];

    if (value === undefined || value.startsWith("--")) {
      throw new Error(`Missing value for --${key}`);
    }

    if (key === "version") {
      parsed.version = value;
    } else if (key === "source-root") {
      parsed.sourceRoot = value;
    } else if (key === "out") {
      parsed.out = value;
    } else if (key === "site-url") {
      parsed.siteUrl = value;
    } else if (key === "base-path") {
      parsed.basePath = value;
    } else {
      throw new Error(`Unknown argument: --${key}`);
    }

    index += 1;
  }

  if (!parsed.version) {
    throw new Error("Missing required --version argument");
  }

  return parsed;
}

function normalizeToken(value) {
  return value.trim().toLowerCase();
}

function normalizeBasePath(basePath = "/") {
  if (!basePath) {
    return "/";
  }

  let normalized = basePath.trim();

  if (!normalized.startsWith("/")) {
    normalized = `/${normalized}`;
  }

  if (!normalized.endsWith("/")) {
    normalized = `${normalized}/`;
  }

  return normalized;
}

function runCommand(command, args, repoRoot, options = {}) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    cwd: repoRoot,
    env: process.env,
    ...options,
  });

  if (result.status !== 0) {
    throw new Error(
      `Command failed (${result.status ?? "unknown"}): ${command} ${args.join(" ")}`
    );
  }
}

async function loadManifest(manifestPath) {
  const raw = await fs.readFile(manifestPath, "utf8");
  return JSON.parse(raw);
}

function resolveVersionEntry(manifest, requestedVersion) {
  const normalizedRequest = normalizeToken(requestedVersion);

  const idMatch = manifest.find((entry) => normalizeToken(entry.id) === normalizedRequest);
  if (idMatch) {
    return idMatch;
  }

  const labelMatch = manifest.find((entry) => normalizeToken(entry.label) === normalizedRequest);
  if (labelMatch) {
    return labelMatch;
  }

  const aliasMatches = manifest.filter((entry) =>
    Array.isArray(entry.aliases) &&
    entry.aliases.some((alias) => normalizeToken(alias) === normalizedRequest)
  );

  if (aliasMatches.length === 1) {
    return aliasMatches[0];
  }

  if (aliasMatches.length > 1) {
    const matches = aliasMatches.map((entry) => entry.id).join(", ");
    throw new Error(`Ambiguous version alias "${requestedVersion}". Matches: ${matches}`);
  }

  throw new Error(`Version not found for "${requestedVersion}"`);
}

async function ensureCleanDirectory(targetDir) {
  await fs.rm(targetDir, { recursive: true, force: true });
  await fs.mkdir(targetDir, { recursive: true });
}

async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function findRepoRoot(startDir) {
  let currentPath = startDir;

  while (true) {
    if (
      (await pathExists(path.join(currentPath, ".git"))) ||
      (await pathExists(path.join(currentPath, ".github")))
    ) {
      return currentPath;
    }

    const parentPath = path.dirname(currentPath);

    if (parentPath === currentPath) {
      throw new Error("Could not find repository root");
    }

    currentPath = parentPath;
  }
}

async function copyDirectoryContents(sourceDir, targetDir) {
  await fs.mkdir(targetDir, { recursive: true });
  const entries = await fs.readdir(sourceDir, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = path.join(sourceDir, entry.name);
    const targetPath = path.join(targetDir, entry.name);

    if (entry.isDirectory()) {
      await fs.cp(sourcePath, targetPath, { recursive: true });
    } else if (entry.isFile()) {
      await fs.copyFile(sourcePath, targetPath);
    }
  }
}

async function exportStaticVersion(versionDir, outputDir) {
  const entries = await fs.readdir(versionDir, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = path.join(versionDir, entry.name);
    const targetPath = path.join(outputDir, entry.name);

    if (entry.isFile()) {
      if (entry.name.startsWith(".")) {
        continue;
      }

      if (/^package(-lock)?\.json$/u.test(entry.name)) {
        continue;
      }

      await fs.copyFile(sourcePath, targetPath);
      continue;
    }

    if (!entry.isDirectory()) {
      continue;
    }

    if (entry.name === "public") {
      await copyDirectoryContents(sourcePath, outputDir);
    }
  }
}

async function detectBuildMode(versionDir) {
  const packageJsonPath = path.join(versionDir, "package.json");

  if (!(await pathExists(packageJsonPath))) {
    return "static";
  }

  const packageJson = JSON.parse(await fs.readFile(packageJsonPath, "utf8"));

  if (packageJson.scripts && typeof packageJson.scripts.build === "string") {
    return "build";
  }

  return "static";
}

async function exportBuiltVersion(versionDir, outputDir, repoRoot, { siteUrl, basePath }) {
  const env = {
    ...process.env,
    VITE_BASE_PATH: normalizeBasePath(basePath),
  };

  if (siteUrl) {
    env.VITE_SITE_URL = siteUrl;
  } else {
    delete env.VITE_SITE_URL;
  }

  runCommand("npm", ["run", "build"], repoRoot, {
    cwd: versionDir,
    env,
  });

  const distDir = path.join(versionDir, "dist");

  if (!(await pathExists(distDir))) {
    throw new Error(`Expected dist output was not created: ${distDir}`);
  }

  await copyDirectoryContents(distDir, outputDir);
}

async function writePagesGuardrails(outputDir) {
  const noJekyllPath = path.join(outputDir, ".nojekyll");
  await fs.writeFile(noJekyllPath, "");
}

async function main() {
  try {
    const repoRoot = await findRepoRoot(currentDir);
    const options = parseArgs(process.argv.slice(2));
    const sourceRoot = path.resolve(repoRoot, options.sourceRoot);
    const manifestPath = path.join(sourceRoot, "docs/versions/manifest.json");

    if (!(await pathExists(manifestPath))) {
      throw new Error(`Manifest file does not exist: ${manifestPath}`);
    }

    const manifest = await loadManifest(manifestPath);
    const versionEntry = resolveVersionEntry(manifest, options.version);
    const outputDir = path.resolve(repoRoot, options.out);
    const versionDir = path.join(sourceRoot, "prototype/versions", versionEntry.id);

    if (!(await pathExists(versionDir))) {
      throw new Error(`Version directory does not exist: ${versionDir}`);
    }

    console.log(`Resolved version: ${versionEntry.id}`);
    console.log(`Source root: ${path.relative(repoRoot, sourceRoot)}`);
    console.log(`Source directory: ${path.relative(repoRoot, versionDir)}`);
    console.log(`Output directory: ${path.relative(repoRoot, outputDir)}`);

    runCommand("npm", ["--prefix", sourceRoot, "run", "prepare:assets"], repoRoot);
    await ensureCleanDirectory(outputDir);

    const buildMode = await detectBuildMode(versionDir);

    if (buildMode === "build") {
      console.log("Export mode: build");
      await exportBuiltVersion(versionDir, outputDir, repoRoot, options);
    } else {
      console.log("Export mode: static");
      await exportStaticVersion(versionDir, outputDir);
    }

    await writePagesGuardrails(outputDir);
    console.log("Export complete.");
  } catch (error) {
    console.error(error.message);
    printUsage();
    process.exit(1);
  }
}

await main();
