# Contributing

## Overview

This repository uses Conventional Commits for commit messages.

Expected commit title format:

`type(scope): short imperative summary`

Example:

`ci(pages): add GitHub Pages deployment workflow`

## Commit Types

Use the commit type that best matches the intent of the staged changes:

- `feat` for new behavior or user-visible functionality
- `fix` for bug fixes or broken behavior
- `refactor` for internal restructuring without intended behavior change
- `test` for test-only changes
- `docs` for documentation-only changes
- `chore` for maintenance or housekeeping
- `ci` for GitHub Actions and deployment automation
- `build` for bundling, packaging, generated asset pipeline, or dependency changes
- `perf` for performance improvements

## Scope Rules

Determine the scope from the primary staged area whenever possible.
If the staged changes clearly belong to one area, the scope should not be omitted.

Current scope mapping:

- `.github/workflows/deploy-pages.yml` -> `pages`
- other `.github/workflows/*` -> `workflow`
- `site/favicon/*` -> `favicon`
- `site/robots.txt` or `site/sitemap.xml` -> `seo`
- `site/en/*` -> `site-en`
- `site/assets/*` -> `site`
- `site/index.html` -> `site`
- `.codex/skills/portfolio-pages-publisher/*` -> `publisher`
- `.codex/*` outside that skill -> `codex`
- `prototypes/*` -> `prototype`

If multiple unrelated areas are staged together, choose the scope that best represents the main intent of the change. If no scope is clearly correct, omit it instead of guessing.

## Summary Style

Keep the summary:

- short
- specific
- imperative
- focused on the actual outcome of the change

Prefer summaries such as:

- `fix(seo): correct sitemap metadata`
- `feat(site): update landing page content`
- `chore(favicon): refresh site manifest assets`

Avoid vague summaries such as:

- `update files`
- `changes`
- `fix bug`
- `modify website`

## Recommended Workflow

1. Stage only related files together.
2. Generate the commit message from staged changes in VS Code Source Control.
3. Check that the generated title follows `type(scope): summary`.
4. Adjust the scope or summary manually if the staged set mixes multiple areas.
5. In VS Code, use [`.vscode/instructions/commit-message.md`](./.vscode/instructions/commit-message.md) to generate commit messages.
