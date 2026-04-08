# GreenZenMonk Portfolio Site

Magyar leírás: [README.hu.md](README.hu.md)

This repository is the GitHub Pages publication target for the bilingual GreenZenMonk portfolio site.
It contains the static site output served from GitHub Pages and the prototype workspace used to develop, compare, and export portfolio versions.

Live site:

- Hungarian: `https://green-zen-monk.github.io/`
- English: `https://green-zen-monk.github.io/en/`

## Overview

The repository has two main roles:

- `site/` contains the published GitHub Pages output
- `prototypes/` contains the source workspace for local development, version comparisons, asset preparation, and export

The published portfolio is bilingual and currently exposes Hungarian and English pages from the same deployment.

## Repository Structure

```text
site/                         Published GitHub Pages output
  index.html                  Hungarian landing page
  en/                         English page entry
  assets/                     Built frontend assets
  favicon/                    Shared favicon package

prototypes/                   Source workspace for portfolio development
  README.md                   English prototype documentation
  README.hu.md                Hungarian prototype documentation
  package.json                Local development entry point
  docs/                       Shared content and visual documentation
  prototype/                  Prototype selector and version implementations
  scripts/                    Asset and local dev automation

.github/workflows/
  deploy-pages.yml            Manual GitHub Pages export and deploy workflow

CONTRIBUTING.md               Commit message and contribution rules
```

## Local Development

Use the `prototypes/` workspace for development.

```bash
cd prototypes
npm install
npm run dev
```

This starts the shared local workflow for the prototype selector and the available portfolio variants.

Important notes:

- local development commands run from `prototypes/`, not from the repository root
- asset preparation is handled through the scripts defined in `prototypes/package.json`
- the generated `site/` output is a publication artifact, not the main editing surface

For deeper prototype-specific instructions, see:

- [prototypes/README.md](prototypes/README.md)
- [prototypes/README.hu.md](prototypes/README.hu.md)

## Deployment

GitHub Pages deployment is defined in `.github/workflows/deploy-pages.yml`.

Current deployment flow:

1. The workflow is triggered manually with a source repository and a version identifier.
2. The workflow checks out the private prototypes source repository.
3. It installs dependencies from the source workspace.
4. It exports the selected version into the local `site/` directory.
5. The exported `site/` directory is uploaded and deployed to GitHub Pages.

This means the root repository acts as the public Pages target, while the prototype workspace and the export pipeline provide the source content and build logic.

## Documentation

Important entry points:

- `CONTRIBUTING.md` for repository-specific contribution and Conventional Commit rules
- `prototypes/README.md` for English prototype workspace documentation
- `prototypes/README.hu.md` for Hungarian prototype workspace documentation
- `prototypes/docs/versions/manifest.json` for canonical prototype version metadata
- `prototypes/docs/wireframe.md` for shared structure and content rules

## Notes

- No code, API, or workflow behavior is changed by this README; it documents the current repository shape.
- The root README is intended for both visitors and contributors: quick project context first, local workflow second.
