#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(currentDir, "..");

function printUsage() {
  console.log(`Usage:
  node .codex/skills/portfolio-pages-publisher/scripts/resolve-deploy-version.mjs
    [--version <id|label|alias>]
    [--ref-from <git-ref> --ref-to <git-ref>]
    [--include-working-tree]
    [--changed-path <path> ...]
    [--repository-name <name> --repository-owner <owner>]
    [--github-output <file>]`);
}

function parseArgs(argv) {
  const parsed = {
    changedPaths: [],
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (!token.startsWith("--")) {
      throw new Error(`Unexpected argument: ${token}`);
    }

    const key = token.slice(2);

    if (key === "include-working-tree") {
      parsed.includeWorkingTree = true;
      continue;
    }

    const value = argv[index + 1];

    if (value === undefined || value.startsWith("--")) {
      throw new Error(`Missing value for --${key}`);
    }

    if (key === "version") {
      parsed.version = value;
    } else if (key === "ref-from") {
      parsed.refFrom = value;
    } else if (key === "ref-to") {
      parsed.refTo = value;
    } else if (key === "changed-path") {
      parsed.changedPaths.push(value);
    } else if (key === "repository-name") {
      parsed.repositoryName = value;
    } else if (key === "repository-owner") {
      parsed.repositoryOwner = value;
    } else if (key === "github-output") {
      parsed.githubOutput = value;
    } else {
      throw new Error(`Unknown argument: --${key}`);
    }

    index += 1;
  }

  if (parsed.refFrom && !parsed.refTo) {
    throw new Error("--ref-to is required when --ref-from is provided");
  }

  return parsed;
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
    if (await pathExists(path.join(currentPath, "prototypes"))) {
      return currentPath;
    }

    const parentPath = path.dirname(currentPath);

    if (parentPath === currentPath) {
      throw new Error("Could not find repository root containing prototypes/");
    }

    currentPath = parentPath;
  }
}

function normalizeToken(value) {
  return value.trim().toLowerCase();
}

function normalizeRef(refValue) {
  return (refValue ?? "").trim();
}

function isZeroRef(refValue) {
  return /^0+$/u.test(refValue);
}

function runGit(args, repoRoot) {
  const result = spawnSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });

  if (result.status !== 0) {
    const details = result.stderr.trim() || result.stdout.trim();
    throw new Error(`Git command failed: git ${args.join(" ")}${details ? `\n${details}` : ""}`);
  }

  return result.stdout;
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

function collectLines(output) {
  return output
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseStatusPaths(statusOutput) {
  return statusOutput
    .split("\n")
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .flatMap((line) => {
      const payload = line.slice(3).trim();

      if (payload.includes(" -> ")) {
        return payload
          .split(" -> ")
          .map((item) => item.trim())
          .filter(Boolean);
      }

      return payload ? [payload] : [];
    });
}

function collectChangedPaths({ repoRoot, refFrom, refTo, includeWorkingTree, changedPaths }) {
  if (changedPaths.length > 0) {
    return changedPaths;
  }

  if (refTo) {
    const normalizedRefFrom = normalizeRef(refFrom);
    const normalizedRefTo = normalizeRef(refTo);

    if (!normalizedRefTo) {
      return [];
    }

    if (!normalizedRefFrom || isZeroRef(normalizedRefFrom)) {
      return collectLines(runGit(["show", "--pretty=", "--name-only", normalizedRefTo], repoRoot));
    }

    return collectLines(runGit(["diff", "--name-only", normalizedRefFrom, normalizedRefTo], repoRoot));
  }

  if (includeWorkingTree) {
    return parseStatusPaths(runGit(["status", "--short", "--untracked-files=all"], repoRoot));
  }

  return [];
}

function classifyChangedPaths(changedPaths, manifestMap) {
  const versionIds = new Set();
  let hasSharedPrototypeChanges = false;

  for (const changedPath of changedPaths) {
    const normalizedPath = changedPath.replace(/\\/gu, "/");

    if (normalizedPath === "prototypes/docs/versions/manifest.json") {
      hasSharedPrototypeChanges = true;
      continue;
    }

    const prototypeMatch = normalizedPath.match(/^prototypes\/prototype\/versions\/([^/]+)\//u);
    if (prototypeMatch) {
      if (manifestMap.has(prototypeMatch[1])) {
        versionIds.add(prototypeMatch[1]);
      }
      continue;
    }

    const docsMatch = normalizedPath.match(/^prototypes\/docs\/versions\/([^/]+)\//u);
    if (docsMatch) {
      if (manifestMap.has(docsMatch[1])) {
        versionIds.add(docsMatch[1]);
      }
      continue;
    }

    if (normalizedPath.startsWith("prototypes/")) {
      hasSharedPrototypeChanges = true;
    }
  }

  return {
    changedVersionIds: [...versionIds].sort((left, right) => left.localeCompare(right)),
    hasSharedPrototypeChanges,
  };
}

function resolveSelection({
  manifest,
  explicitVersion,
  changedVersionIds,
  hasSharedPrototypeChanges,
}) {
  const defaultEntry = manifest.find((entry) => entry.isDefault);

  if (!defaultEntry) {
    throw new Error("No manifest entry with isDefault=true was found.");
  }

  if (explicitVersion) {
    return {
      versionId: resolveVersionEntry(manifest, explicitVersion).id,
      selectionSource: "explicit-version",
      selectionReason: "manual override input was provided",
      defaultEntry,
    };
  }

  if (changedVersionIds.length === 1) {
    return {
      versionId: changedVersionIds[0],
      selectionSource: "git-diff-single-version",
      selectionReason: "exactly one version-owned path changed",
      defaultEntry,
    };
  }

  if (changedVersionIds.length > 1) {
    return {
      versionId: defaultEntry.id,
      selectionSource: "manifest-default-multiple-versions",
      selectionReason: "multiple version-owned paths changed; falling back to manifest default",
      defaultEntry,
    };
  }

  if (hasSharedPrototypeChanges) {
    return {
      versionId: defaultEntry.id,
      selectionSource: "manifest-default-shared-change",
      selectionReason: "only shared prototype paths changed; falling back to manifest default",
      defaultEntry,
    };
  }

  return {
    versionId: defaultEntry.id,
    selectionSource: "manifest-default-no-version-change",
    selectionReason: "no version-owned prototype changes were detected",
    defaultEntry,
  };
}

function buildSiteContext({ repositoryName, repositoryOwner }) {
  if (!repositoryName || !repositoryOwner) {
    return {
      basePath: "/",
      siteUrl: "",
    };
  }

  const isUserSite =
    repositoryName.toLowerCase() === `${repositoryOwner.toLowerCase()}.github.io`;

  return {
    basePath: isUserSite ? "/" : `/${repositoryName}/`,
    siteUrl: `https://${repositoryOwner}.github.io`,
  };
}

async function writeGithubOutput(outputPath, values) {
  const lines = Object.entries(values).map(([key, value]) => `${key}=${value}`);
  await fs.appendFile(outputPath, `${lines.join("\n")}\n`);
}

async function main() {
  try {
    const options = parseArgs(process.argv.slice(2));
    const repoRoot = await findRepoRoot(skillRoot);
    const manifestPath = path.join(repoRoot, "prototypes/docs/versions/manifest.json");
    const manifest = await loadManifest(manifestPath);
    const manifestMap = new Map(manifest.map((entry) => [entry.id, entry]));
    const changedPaths = collectChangedPaths({
      repoRoot,
      refFrom: options.refFrom,
      refTo: options.refTo,
      includeWorkingTree: options.includeWorkingTree,
      changedPaths: options.changedPaths,
    });
    const { changedVersionIds, hasSharedPrototypeChanges } = classifyChangedPaths(
      changedPaths,
      manifestMap
    );
    const selection = resolveSelection({
      manifest,
      explicitVersion: options.version,
      changedVersionIds,
      hasSharedPrototypeChanges,
    });
    const siteContext = buildSiteContext({
      repositoryName: options.repositoryName,
      repositoryOwner: options.repositoryOwner,
    });
    const payload = {
      version_id: selection.versionId,
      changed_versions: changedVersionIds.join(","),
      selection_source: selection.selectionSource,
      selection_reason: selection.selectionReason,
      base_path: siteContext.basePath,
      site_url: siteContext.siteUrl,
    };

    if (options.githubOutput) {
      await writeGithubOutput(options.githubOutput, payload);
    }

    console.log(`Resolved deploy version: ${selection.versionId}`);
    console.log(`Selection source: ${selection.selectionSource}`);
    console.log(`Selection reason: ${selection.selectionReason}`);
    console.log(
      `Changed versions: ${changedVersionIds.length > 0 ? changedVersionIds.join(", ") : "(none)"}`
    );
  } catch (error) {
    console.error(error.message);
    printUsage();
    process.exit(1);
  }
}

await main();
