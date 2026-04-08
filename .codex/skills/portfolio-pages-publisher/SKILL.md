---
name: portfolio-pages-publisher
description: Export a selected portfolio prototype version from this repository's `prototypes/` tree into a GitHub Pages-ready static site, and create or update the matching Pages deploy workflow. Use when Codex needs to publish `default` or `variant-*`, resolve a version by id, label, or alias from `prototypes/docs/versions/manifest.json`, prepare a single-version `site/` output, or maintain `.github/workflows/deploy-pages.yml`.
---

# Portfolio Pages Publisher

## Overview

Publish one portfolio prototype version from `prototypes/` as the repository's
GitHub Pages site. Resolve the version from the manifest first, then export it
into `site/` and keep the Pages workflow aligned with the same version rules.
For production deploys, treat the prototype source as a separately checked out,
private repo and require an explicit version selection.

## Workflow

1. Read `prototypes/docs/versions/manifest.json` before editing export or deploy
   behavior.
2. Resolve the requested version in this order:
   - exact `id`
   - exact `label`
   - unambiguous `alias`
   - otherwise ask which version the user means
3. For production deploys, require the user to name the target version
   explicitly. Do not auto-pick a deploy target from git diff.
4. Refresh the generated build matrix before relying on it:
   - `node .codex/skills/portfolio-pages-publisher/scripts/generate-build-matrix.mjs`
5. For manual local preview from this repo, export from the nested `prototypes/`
   tree:
   - `node .codex/skills/portfolio-pages-publisher/scripts/export-pages-site.mjs --source-root prototypes --version <value>`
6. For GitHub Pages production deploys, export from the separately checked out
   source repo:
   - `node .codex/skills/portfolio-pages-publisher/scripts/export-pages-site.mjs --source-root prototypes-source --version <value>`
7. Decide the build mode from the target version directory:
   - if `package.json` contains `scripts.build`, run the version build and copy
     its `dist/` contents into `site/`
   - otherwise treat the version as static and copy the version root plus its
     flattened `public/` contents into `site/`
8. Apply GitHub Pages guardrails:
   - publish exactly one version at the site root
   - never publish `prototypes/prototype/index.html`
   - keep `site/` generated and ignore it in git
   - write `.nojekyll` into the exported site
9. When the request includes CI or deployment changes, update
   `.github/workflows/deploy-pages.yml` to call the same export script.

## Export Rules

- Always run `npm --prefix prototypes run prepare:assets` before exporting.
- Treat `prototypes/docs/versions/manifest.json` as the canonical version source
  of truth. Do not add a separate Pages manifest.
- Support `--source-root`, `--version`, `--out`, `--site-url`, and `--base-path`.
- Default `--out` to repo-root `site/`.
- Default `--source-root` to repo-root `prototypes/` for local use.
- Default `--base-path` to `/`.
- Pass `VITE_BASE_PATH` to build-based versions. Pass `VITE_SITE_URL` only when
  the caller provides it.
- If alias resolution is ambiguous, stop and ask instead of guessing.

## Current Build Matrix

`references/build-matrix.md` is generated, not hand-maintained. Refresh it with
`scripts/generate-build-matrix.mjs` whenever the manifest changes, a version is
added or removed, or the build strategy inside a version folder changes.

Use the generated matrix as a quick snapshot only. If it conflicts with the
live repo layout, trust `prototypes/docs/versions/manifest.json` and the actual
version directory contents over the markdown snapshot.

## Workflow Rules

- Trigger Pages deployment manually with `workflow_dispatch`.
- Require `workflow_dispatch.inputs.source_repo`.
- Require `workflow_dispatch.inputs.version_id`.
- Check out the external private prototype repo from its `main` branch into
  `prototypes-source/`.
- Authenticate the external checkout with the `PROTOTYPES_REPO_TOKEN` secret.
- Upload `site/` as the Pages artifact instead of committing built output.

## Response Pattern

When the user asks for publishing help, respond with:

1. the resolved target version
2. whether the export path is build-based or static
3. whether the workflow also needs to be created or updated

If the requested version token could map to more than one manifest entry, ask a
short clarification instead of exporting the wrong site.
