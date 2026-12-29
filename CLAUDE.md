# CLAUDE.md — smurphs_cooking

Instructions for Claude Code **and** claude.ai/code (cloud) sessions working in this repo.
Both read this file. Edit it in dev-hub (`repos/smurphs_cooking/CLAUDE.md`), not
here: this copy is replaced from the master at the start of each task.

## What this is
Kyle Murphy's personal recipe site ("The Recipe Vault"), a Jekyll site on GitHub Pages at
`https://kylermurphy.github.io/smurphs_cooking`. Client-side search, tag filtering, and
serving-size scaling; no backend.

## Environment & build
- **Jekyll** is what deploys: GitHub Pages builds from `main` / root. Config in
  `_config.yml` (`baseurl: "/smurphs_cooking"` — always link via `relative_url`).
- `Gemfile` pins `github-pages` (matches what GitHub Pages actually builds with, and bundles
  `jekyll-redirect-from` and friends) plus `webrick` (dropped from the Ruby ≥ 3 stdlib,
  needed for `jekyll serve`). Build locally with `bundle install && bundle exec jekyll build`
  (or `serve`) — see Learnings for sandbox-specific gotchas.
- `.github/workflows/ci.yml` runs on every push to `main` and every PR: a front-matter check
  on `_recipes/*.md` (`title`/`date` required) plus `bundle exec jekyll build`.

## Layout
- `_recipes/*.md` — one recipe per file; the filename is the URL slug
  (`/recipes/<name>/`). The layout `recipe` is applied automatically.
- `_layouts/`, `_includes/` — page templates; `index.html`, `tags.html` — list pages.
- `assets/js/`: `search.js` (search, phone menu, tag filter), `scale.js` (serving scaling),
  `theme.js` (light/dark), `wake.js` (keep screen on); `assets/css/main.css`; source icons (`instagram`/`blueapron`/`hellofresh`/`web.png`)
  chosen from `png_list` in `_config.yml`.

## Recipe format
- Front matter: `title`, `date` (required); `description`, `tags`, `servings`,
  `prep_time`, `cook_time`, `total_time`, `src_url` (original post/page), `base_url`
  (source site, picks the icon), `image` (`/assets/recipes/<slug>.webp`, 720 × 848, cropped to the
  food) and `image_credit` (`@creator`). Without `image` the site shows a placeholder.
- Sections: `## Ingredients` (bullet list), `## Instructions` (numbered),
  `## Notes` (blockquote). The CSS and scaling JS depend on these headings.
- Tags are lowercase (see Learnings).
- New recipes usually come from the **recipe_scraper** package (dev-hub `RCP-`).

## Commands
- No test suite. Verify with `bundle exec jekyll build` (and `serve`) and check that the
  index, tags page, and a recipe page render and scale correctly.

## Learnings

Durable facts from past tasks, promoted from `log/<ID>.md` by `mark-done` (max ~15).

- `tags.html` groups tags case-sensitively but its anchors use `slugify`, so mixed-case
  tags create duplicate groups. Keep tags lowercase. (COOK-6)
- Files the site doesn't need must be listed in `_config.yml` `exclude`, or Jekyll
  publishes them — check it against the repo's actual root file list when adding a new root
  file; `CLAUDE.md` was missing and got built into the site as `CLAUDE.html` until COOK-2
  added it. (COOK-1, COOK-2)
- Renamed recipes keep their old URL with `redirect_from` front matter
  (`jekyll-redirect-from`, listed in `_config.yml` `plugins`); COOK-3's Gemfile (via
  `github-pages`) already includes it. (COOK-8)
- Decision: `build.py` + `templates/` (the unused Jinja generator) were deleted, not
  documented-and-kept — Jekyll is the only generator that has ever deployed the live site,
  and the Jinja script was dead template scaffolding (wrong site title, missing companion
  module and `requirements.txt`). (COOK-2)
- In this sandbox, `bundle` defaults to a bundler version that fails to resolve
  `github-pages`'s dependency tree (old nested `Gemfile.lock` format) — use `bundle _2.5.22_
  install` / `bundle _2.5.22_ exec …` instead. Also set `LANG=C.utf8 LC_ALL=C.utf8`: with no
  locale set, `jekyll-sass-converter` 1.x errors on non-ASCII bytes in `.scss`
  (`Invalid US-ASCII character`). Neither should matter on GitHub Actions (UTF-8 by default).
  (COOK-3)
- The front-matter check script needs `permitted_classes: [Date]` on `YAML.safe_load` —
  `date:` values parse as a YAML date/timestamp, which Psych's safe loader rejects by default
  (`Psych::DisallowedClass`). (COOK-4)
- `assets/js/scale.js` only scales the first list on a recipe page, so keep all ingredients in one
  flat list with no sub-headings. Mark groups with a plain bullet such as `For the sauce:`.
  (COOK-7, COOK-9)
- `scale.js` scales only the amount at the start of an ingredient line (fractions and ranges
  work). Give one unit per line, since an equivalent in brackets won't scale. (COOK-10)
- Every color in `main.css` is a token with a dark and a light value. Add new colors to both sets
  and keep text at 4.5:1 contrast or better. (COOK-11)
- Don't put `position: fixed` elements inside `.site-header`: its `backdrop-filter` makes them
  relative to the header, not the screen. (COOK-11)
- The CSP blocks inline scripts, so scripts go in `assets/js/`. `theme.js` must stay non-deferred in
  the head, or the wrong theme flashes. (COOK-11)
- HelloFresh pages include the full recipe as JSON-LD (`"@type": "Recipe"`) for 2 servings. The
  4-serving amounts are in the `yields` of `__NEXT_DATA__`, and not everything doubles. (COOK-13)
- Keep instruction steps plain text. Steps are a CSS grid, so code, bold or a link inside a step breaks
  onto its own line. Write temperatures as 400°F, without backticks. (COOK-14)
- Get Instagram photos from `/p/<code>/embed/captioned/` (`EmbeddedMediaImage`), not `og:image`, which
  is small and has a play button. Space requests about 25 seconds apart to avoid a 429. (COOK-15)

## Task protocol (dev-hub tasks)

Tasks come from **dev-hub** (`kylermurphy/dev-hub`). Its `CLAUDE.md` → **Task protocol** is the
full, authoritative version; this is the summary. Each task is self-contained: start from its
board row alone.

- **Branch** `task/<ID>-<slug>` off the default branch; never commit to `main`.
- **First commit:** sync this file from its dev-hub master
  (`repos/smurphs_cooking/CLAUDE.md`). Edit instructions in the master, never here.
- **Plan** saved to dev-hub `log/<ID>.md` before heavy work, naming who does each step (main
  model or a subagent). `plan-task <ID>` discusses it and **waits for Kyle's go**;
  `run-task <ID>` plans and runs without waiting, stopping only under dev-hub `CLAUDE.md` →
  When to stop and ask. A `plan <ID>` dry run saves nothing. **Draft PR** following dev-hub's `templates/PULL_REQUEST_TEMPLATE.md`
  (not copied here): ID, what, why, how tested, DoD check.
- **Bookkeeping** (`log/<ID>.md`, `TASK_LOG.md` row, board Status → `WIP`) goes straight to
  dev-hub `main`. In a branch-restricted session it goes to the designated branch with an
  open PR instead (say so in chat; never merge it yourself). Only `mark-done <ID>` sets `Done`.
- **Stop states:** `Blocked` (fill `## Blocked / open questions`) or `Usage-stopped`; keep
  `Next step` current and resume with `pickup-task <ID>`.
- **Batches** (`multi-task`, or `plan-task` with several IDs): one branch
  `task/<ID>+<ID>+…-<slug>` and one PR for up to 5 simple tasks; each keeps its own log, and
  commits are prefixed with their ID. A `Blocked` task is dropped from the batch; the rest
  ship. Rules: dev-hub `CLAUDE.md` → Batches.
- **Features** (dev-hub `FEATURE_BOARD.md`): larger work on one long-lived branch
  `feature/<ID>-<slug>` (IDs like `<PREFIX>FA`). Its subtasks (`<PREFIX>FA1`, …) are committed
  straight onto it, each commit prefixed with the subtask ID, after merging the default branch
  in; one draft PR into `main` carries the whole feature. Rules: dev-hub `CLAUDE.md` → Features.
- **Learnings:** mark lasting findings as `Learning:` lines in the log; `mark-done` promotes
  them into `## Learnings` above (via the master).
- **Subagents:** delegate only broad/mechanical work to cheaper models, per dev-hub
  `CLAUDE.md` → Subagents; the main session does all commits and pushes.
- Build the site locally and check the index, tags, and a recipe page before the PR.
- Definition of done = the task's row on dev-hub `TASK_BOARD.md`.

## Task board
This repo's backlog IDs use the **`COOK-`** prefix.
