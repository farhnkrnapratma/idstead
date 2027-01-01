# Contributing

Everyone taking part in this project follows the [Code of Conduct](CODE_OF_CONDUCT.md).

This guide is for people who change Idstead itself: set it up locally, run the checks, follow the branch and commit rules, and keep the docs accurate. To run your own instance, start with the [documentation](docs/README.md) instead. Code conventions for the coding agent are in [CLAUDE.md](CLAUDE.md).

## Contents

- [Local setup](#local-setup)
- [Repository layout](#repository-layout)
- [Everyday commands](#everyday-commands)
- [Testing](#testing)
- [Tooling](#tooling)
- [Branches](#branches)
- [Commits](#commits)
- [Releases](#releases)
- [Writing docs](#writing-docs)
- [Before you push](#before-you-push)
- [Rules of thumb](#rules-of-thumb)
- [Licensing](#licensing)
- [Security issues](#security-issues)

## Local setup

### Prerequisites

- [Bun](https://bun.com/) 1.5 or later. Bun is the only package manager: use `bun` and `bunx`, never npm, npx, yarn or pnpm.
- Optional: [TruffleHog](https://github.com/trufflesecurity/trufflehog#installation). The pre-commit secret scan uses it and is skipped when it is missing.

### Install

```sh
git clone https://github.com/farhnkrnapratma/idstead.git
cd idstead
bun install
```

`bun install` runs the root `prepare` script. It runs each app's `prepare` (SvelteKit sync), then installs the Git hooks from `tooling/git-hooks/`.

### Environment variables

Copy `.env.example` to `.env` in the repository root and fill in the values. Every app reads that one file: the Vite configs point their env folder at the root, and Bun loads it for tests and scripts. At minimum, set `PUBLIC_SITE_URL` and `PUBLIC_API_BASE_URL`. To use a secret manager instead, start each command through it, for example `phase run --env dev -- bun run dev`. [Environment variables](docs/03-reference/02-environment-variables.md) lists what each variable does.

### Local database and test data

The dev servers never touch the production database. They share a local D1 database in `.wrangler/state/v3` at the repository root. Create it, or apply new migrations after a pull:

```sh
bun run db:local
```

The first run applies every migration in `packages/data/d1/migrations/` and lists them. A later run with nothing new ends with:

Output:

```text
✅ No migrations to apply!
```

Fill the database with [Faker](https://fakerjs.dev) data so pages can be checked empty and under load:

```sh
bun run seed:local small
```

Output:

```text
$ bun tooling/seedLocal.ts small
Saved the current local data as <repository>/.wrangler/state/seed-baseline.sqlite.
Local D1 is now 'small': db_cache_generations=14, db_identity_versions=1, db_profiles=1, db_documents=1, db_posts=10, db_post_stats=10, db_comments=80, db_comment_reports=20, db_views=3000, db_admin_notifications=217, db_subscribers=50, db_oidc_subject=1, db_activity_log=400, db_feedback_events=120
Stored content/posts/seed/post.md in local R2.
```

When the database has no profile, the seed adds one (`author@example.com`) and an active resume document served from `http://127.0.0.1:8790`, the fixture the live API suite starts. Set `RESUME_FIXTURE_PORT` to use another port, for both the seed and the suite. Every seeded post reads one body, stored in the local R2 bucket.

| Size | Effect |
| --- | --- |
| `empty` | Deletes every row. |
| `small`, `large`, `huge` | Add posts, comments, reports, feedback, views, activity log entries and subscribers. `huge` adds 250 posts, 25,000 comments, 250,000 views and 60,000 activity entries. |
| `restore` | Puts back the data saved before the first seed. |

The first run saves the current local data as `.wrangler/state/seed-baseline.sqlite`, and every run starts from that baseline. Seeded posts reuse the newest real post's content path, so seeding writes only the local D1 file, never R2. That also means seeded posts have no body locally: `/v1/blog/content` answers `502 BLOG_CONTENT_FETCH_FAILED` for them.

### Dev servers

```sh
bun run dev                              # public site (Vite)
bun run dev:admin                        # admin portal, http://localhost:5174
bun run --filter @idstead/api dev        # API worker, http://localhost:8787
bun run --filter @idstead/jobs dev       # jobs worker, http://localhost:8788 (--test-scheduled)
```

`ASSET_BUCKET` uses a local R2 bucket in `.wrangler/state`, so local uploads never reach the real bucket. Only the `AI` binding is remote.

### Local tips

- **Local admin sign-in:** without `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` and `ADMIN_EMAILS`, the admin dev server on `localhost` signs you in as `admin@localhost` without Cloudflare Access. A production build never does.
- **Local API from the site:** set `PUBLIC_API_BASE_URL=http://localhost:8787` for the web process.
- **Workers AI:** comment moderation and ARD search call real Workers AI and do not work offline.
- **Turnstile:** development uses Cloudflare's dummy Turnstile keys for the public forms.

## Repository layout

| Path | Deploys as | What it is |
| --- | --- | --- |
| `apps/web` | the site's apex domain | Public site (SvelteKit): pages, blog, legal pages, feeds and discovery. |
| `apps/admin` | `admin.` subdomain | Admin portal (SvelteKit). |
| `apps/api` | `api.` subdomain, `/v1` | Public read-only REST API (Hono). |
| `apps/jobs` | queue consumer and cron | Newsletter delivery, post render refreshes and storage cleanup. |
| `packages/lib` |  | Site feature components, server helpers and API handlers. |
| `packages/ui` |  | The design system (`@idstead/ui`): tokens, styles, UI primitives and stores. |
| `packages/domain` |  | Pure helpers and types (`@idstead/domain`), including the instance configuration schema. |
| `packages/data` |  | The server-only data layer (`@idstead/data`): repository ports and their adapters. |
| `packages/mdrs/core` |  | The MDRS engine (`@mdrs/core`). |
| `packages/mdrs/dom` |  | The browser side of MDRS (`@mdrs/dom`) and `mdrs.css`. |
| `packages/mdrs/editor` |  | The Markdown editor (`@mdrs/editor`). |
| `tooling/` |  | Build tooling, Git hooks and the setup script. See [Tooling](#tooling). |

Lib code must type-check in both web and admin, so don't use app-specific typed routes inside `packages/lib`.

## Everyday commands

```sh
bun run check        # biome check, instance config, svelte-check (web, admin) and tsc
bun run lint         # biome lint: recommended rules, import boundaries and deprecated imports
bun run format       # biome format --write
bun run test         # bun test tests
bun run coverage     # the suite plus a loader of every source file, checked against coverage.json
bun run build        # build every app (SvelteKit builds and wrangler dry-run bundles)
```

Type checking runs on TypeScript 7. `svelte-check` runs with `--tsgo-experimental-api`, which checks with TypeScript 7 and still loads the TypeScript 6 API, so both packages stay installed. Biome's `noDeprecatedImports` fails on any import marked `@deprecated`; when a transitive dependency pulls in a deprecated release, pin it with `overrides` in the root `package.json`.

## Testing

Tests live in `tests/` at the repository root and import from `packages/*/src` and `apps/*/src`. Tests that need their own process (a different `$app/env/public` value, for example) live under `tooling/` and are listed in `tooling/coverage.ts`.

### Live API suite

`tests/apiV1.test.ts` runs against a real API worker and is skipped unless `API_TEST_BASE_URL` is set:

```sh
bun run --filter @idstead/api dev
```

In a second terminal:

```sh
API_TEST_BASE_URL=http://localhost:8787 bun test tests/apiV1.test.ts
```

Against `localhost`, the suite serves the seeded resume PDF on `127.0.0.1:8790` (or `RESUME_FIXTURE_PORT`) and stops it when it ends. Run `bun run seed:local small` first so every test has data.

The suite sends about 50 requests. The rate limit is 60 per minute, so wait a minute between runs.

### What each test file covers

| File | Covers |
| --- | --- |
| `apiV1.test.ts` | Live v1 contract: discovery, parameters/aliases, blog, comments, views, author/Resume byte-equality, PDF checksum headers, search, CORS, 404/405, error envelope shape |
| `apiV1Handlers.test.ts` | Offline v1 handlers: `/resume` equals `/author?field=resume`, no DB IDs, checksum rules, markdown negotiation, comment nesting |
| `apiParams.test.ts` | `parseApiParams`, aliases, conflicts, `output` vs `Accept`, boolean and number parsing |
| `postSlug.test.ts` | Post slugs and the slug regeneration plan |
| `sanitizePublicApiData.test.ts` | `sanitizePublicApiData` drops row IDs and the avatar and banner asset versions from `/v1/author` |
| `ard.test.ts`, `ardIngestion.test.ts` | ARD manifest, search, filters, facets, tokens, no lexical fallback; index ingestion and persistence |
| `mdrsConditionals.test.ts`, `mdrsResolveDefines.test.ts` | Strings, the ternary, `:::if` and `${if}` blocks (nesting, protection, errors, live-data detection); `resolveDefines` for `.md` and `.txt` exports |
| `markdown.test.ts`, `frontmatter.test.ts`, `postAssetMarkdown.test.ts` | Markdown engine output; YAML frontmatter and `:::define` validation; post images (AVIF with WebP fallback) and WebM videos |
| `mdrsDocsSnapshot.test.ts` | Snapshot of the rendered HTML for every ` ```mdrs ` example in `fixtures/mdrs-examples/` (the examples of the MDRS syntax guide, kept as a regression net for the TypeScript engine) and for `fixtures/markdown-demo.md`. After an intended engine change, review the diff and refresh it with `bun test tests/mdrsDocsSnapshot.test.ts --update-snapshots` |
| `mdrsRenderVersion.test.ts`, `postRender.test.ts`, `blogPostSave.test.ts` | `RENDER_VERSION` is bumped whenever the MDRS snapshot changes; render file paths, live-data detection and render file validation; the save stores the render next to the markdown and survives a failed render upload |
| `postRenderRefresh.test.ts` | The render refresh re-renders live, missing and outdated renders within its budget |
| `spotlightMatch.test.ts` | Spotlight search ranking, case-sensitive, whole-word and regex modes, and match highlighting |
| `editorTextEdits.test.ts` | Markdown editor helpers: selection wrapping, Tab indent, list and quote continuation, cursor position, asset markdown, and highlighting that keeps every `$` so the overlay lines up |
| `sanitizeHtml.test.ts`, `decodeHtmlEntities.test.ts` | Hostile input, and engine output surviving the allow-list; single-level entity decoding |
| `docsLayout.test.ts` | `docs/` folders are numbered `001…n` and every relative link and anchor resolves |
| `csp.test.ts`, `cspHashes.test.ts` | Content-Security-Policy builder, script hashes, and the static start-up scripts shared by both apps |
| `robots.test.ts` | `robots.txt` directives and preview blocking |
| `moderation.test.ts`, `inferenceQueue.test.ts` | Llama Guard moderation parsing; Workers AI concurrency limit |
| `accessAuth.test.ts` | Cloudflare Access token checks (signature, `iss`, `aud`, expiry, `type`, `ADMIN_EMAILS`) and the loopback-only dev identity |
| `secretLockout.test.ts` | Lockout counter for failed client secrets (salted hashes, shared counter, in-memory counter without the database) |
| `ipSalt.test.ts` | `ipSalt` prefers the Worker binding and never falls back to a hard-coded salt |
| `adminNoShortcuts.test.ts`, `adminEmptyStates.test.ts` | Admin UI rules |
| `newsletterQueue.test.ts`, `newsletterBroadcast.test.ts`, `unsubscribeUrl.test.ts`, `contactEmail.test.ts` | Queue message validation; broadcast claims, idempotency keys and the `PUBLIC_SITE_URL` link fallback; unsubscribe URL; contact email rendering |
| `blogBannerRoute.test.ts` | Banner object keys and CDN URLs, reserved slugs, and that banners and content are served from the CDN, not the Worker |
| `blogStorageCleanup.test.ts`, `blogPostInput.test.ts`, `postSaveClient.test.ts` | Markdown cleanup queue, post input validation, save button label |
| `r2.test.ts` | `ASSET_BUCKET` binding helpers: missing binding, copy, paginated list and batched delete, create-once put |
| `assetNaming.test.ts` | Asset file names and alt text |
| `avatarFormats.test.ts`, `imageSources.test.ts`, `identityFallback.test.ts`, `siteBannerUpload.test.ts`, `contentImageAvif.test.ts` | Avatar WebP/AVIF validation, `<picture>` sources, identity fallbacks, site banner package, content image AVIF variant |
| `resumePdf.test.ts`, `resumeVersion.test.ts`, `resumeChecksums.test.ts`, `dataExport.test.ts` | Resume PDF generation, resume version bumps, coreutils checksums and storage keys, data export |
| `openpgp.test.ts`, `wkdRoute.test.ts` | OpenPGP key parsing, detached resume signatures, key discovery (WKD hashes, keyservers) and the resume verification bundle; WKD direct-method lookup |
| `analyticsSettings.test.ts`, `analyticsTag.test.ts` | Analytics provider validation and public facts, `GET /v1/analytics`; the `%idstead.analytics%` placeholder, each provider's head snippet and CSP sources |
| `*.contract.test.ts` | One suite per port group from `tests/contracts/` (blog, author, subscribers, activity, admin posts and author, resume documents, OIDC), plus the legal page, site data, site settings and support store adapters, all on the `bun:sqlite` D1 shim |
| `d1Schema.test.ts`, `d1Activity.test.ts`, `d1AdminAuthor.test.ts`, `d1AdminPosts.test.ts`, `feedbackMigration.test.ts` | Tables the adapters query, defaults and constraints; feedback votes, the activity log, profile saves and post operations on D1; migration 0008 keeps feedback events and their operations |
| `dataStores.test.ts`, `resultCache.test.ts`, `pageDataCache.test.ts` | Store wiring from the D1 and bucket bindings; the generational read cache; the edge cache key for section page data |
| `oidcAuthorize.test.ts`, `oidcClients.test.ts`, `oidcDiscovery.test.ts`, `oidcEnabled.test.ts`, `oidcEndpoints.test.ts` | OpenID Connect authorize checks, client input, signing key and discovery, the `OIDC_ENABLED` switch, token, userinfo and revoke endpoints with lockout |
| `activityLogIp.test.ts`, `csrf.test.ts`, `writeFreeze.test.ts`, `siteOrigin.test.ts` | Client address for the activity log and that admin routes log through `logAdminActivity`; the cross-site form check; `WRITES_FROZEN`; origin parsing |
| `instanceConfig.test.ts`, `setupPlan.test.ts`, `apiReadme.test.ts`, `naming.test.ts` | `idstead.jsonc` resolution, the setup plan, the API README template, and that only the instance files name the instance |
| `adminPublicSite.test.ts`, `listFieldError.test.ts`, `readJson.test.ts`, `filterMenu.test.ts` | Admin links to the public site, list field validation, JSON response reading, filter counts |
| `avatarLookup.test.ts`, `pngEncoder.test.ts`, `postBannerMove.test.ts` | Gravatar-style avatar lookup, the indexed PNG encoder, banner moves on publish and unpublish |
| `projectLists.test.ts`, `githubProjects.test.ts`, `publishedEmail.test.ts`, `newsletterSignup.test.ts`, `copyright.test.ts`, `mailMetadata.test.ts` | Homepage project order, GitHub fetching, the published contact email, when the newsletter signup shows, the copyright line, email dates |
| `shortcuts.test.ts`, `tocRail.test.ts`, `tocScroll.test.ts`, `serviceStatus.test.ts`, `typography.test.ts`, `entities.test.ts` | Keyboard shortcuts and key conflicts, the table of contents rail and scroll sync, service status labels, fonts and OpenType features, the shared entity decoder |
| `a11ySettings.test.ts`, `focusHighlight.test.ts`, `frameScheduler.test.ts`, `calendarWeekColumns.test.ts`, `codeScrollbar.test.ts`, `deviceClass.test.ts`, `qrSvg.test.ts`, `skipLink.test.ts` | UI helpers: accessibility settings, focus, frame scheduling, calendar, code block scrollbar, device class, QR SVG, one skip link per page |


`tests/fixtures/` holds the binary and Markdown fixtures (AVIF images, OpenPGP keys, `markdown-demo.md`).

### Not covered by tests

Verify these by hand, for example with `curl` against `wrangler dev`, when you change them:

- the web OpenAPI mirror, `llms.txt`, `llms-full.txt`, agent skills and `api-catalog`;
- the rate limiter;
- OpenAPI-versus-handler consistency;
- the jobs worker's `queue()` and `scheduled()` handlers.

## Tooling

| Path | Purpose |
| --- | --- |
| `tooling/git-hooks/pre-commit` | Runs TruffleHog (`--results=verified --fail`) on staged files and **blocks** the commit on a verified secret. If `trufflehog` is not installed it prints a warning and lets the commit through. |
| `tooling/git-hooks/commit-msg` | Runs `bunx --no-install commitlint --edit` on the commit message and **blocks** a message that breaks the Conventional Commits rules in `commitlint.config.ts`. |
| `tooling/git-hooks/install.sh` | Copies `pre-commit` and `commit-msg` into `.git/hooks/`. The root `prepare` script runs it during `bun install`. |
| `tooling/lib-usage.ts` | Prints which apps reach each file in `packages/lib/src`, directly or through other lib files, grouped as `web-only`, `admin-only`, `shared: …`, `only tests` or `unused`. Named imports from the `index.ts` barrel count toward the file that defines them. Run `bun run lib-usage` (`bun run lib-usage --json` for machine-readable output) before moving lib code into a package or an app. |
| `tooling/configure.ts` | `bun run configure` renders each `apps/*/wrangler.jsonc` from its `wrangler.template.jsonc` and `idstead.jsonc`; `--check` (part of `bun run typecheck`) fails when a rendered file is out of date. See [instance configuration](docs/03-reference/01-instance-configuration.md). |
| `tooling/setup.ts`, `tooling/setup/plan.ts` | `bun run setup [dry-run\|apply]` sets up an instance; the pure planning helpers in `plan.ts` are covered by `tests/setupPlan.test.ts`. See [the setup script](docs/01-getting-started/01-setup-script.md). |
| `tooling/vite/webp-wasm-plugin.ts` | Vite plugin that provides `virtual:banner-webp-wasm`, the WebP decoder WASM used by server-side banner and content-image validation. It is inlined as base64 or imported as a module, depending on the build. |

### Import boundaries

Biome enforces these import boundaries: the GritQL plugins in `tooling/biome/` (type-only imports stay allowed) and `noRestrictedImports` in `biome.jsonc` for `createD1*` and `@supabase/*`:

- **Browser code never imports server modules.** `.svelte` and `.svelte.ts` files, plus `packages/lib/src/{components,layout,article,stores,utils}`, fail lint when they import a path containing `server/` (`#lib/server/*`, `$lib/server/*`, `../server/*`).
- **The MDRS engine is standalone.** Files under `packages/mdrs/core/` fail lint when they import `#lib`, `@idstead/*`, `$app/*`, `$lib` or `svelte`. `get()` reaches the network through an injected `JsonFetcher` (`fetchJson` in `packages/lib/src/server/mdrsFetch.ts` on the server, the `/api/internal/admin/mdrs-get` proxy in `apps/admin/src/lib/mdrsPreview.ts` for the admin preview).
- **The design system depends only on the domain.** Files under `packages/ui/` fail lint when they import `#lib`, `@idstead/lib`, `@mdrs/core` or a `server/` path.
- **The MDRS browser layer and the editor stay out of lib.** Files under `packages/mdrs/dom/` may import only `@idstead/ui`, `@idstead/domain` and `@mdrs/core`; files under `packages/mdrs/editor/` must not import `#lib`, `@idstead/lib` or a `server/` path.
- **The domain is pure.** Files under `packages/domain/` fail lint when they import `#lib`, any `@idstead/*` package, `$app/*`, `$lib` or `svelte`.
- **The data layer is D1 only.** Files under `packages/data/` may import only `@idstead/domain`, and only `packages/lib/src/server/data.ts` may import its adapter factories (`createD1*`); everything else builds stores with `dataStores()`.
- **No Supabase.** `@supabase/*` imports fail lint everywhere: admin sign-in goes through Cloudflare Access.

### Claude Code hooks (`.claude/`)

`.claude/settings.json` wires these hooks:

- `.claude/hooks/block-bad-commit.sh` runs before every `git commit` issued by an agent:
    - It refuses commits on `main`.
    - It runs `bunx biome check` on the files to be committed (staged files, plus modified tracked files with `-a`/`--all`), then `bun run typecheck`, and blocks the commit if either fails. It never rewrites files; fix them with `bunx biome check --write <files>`, re-add them and retry.
- `.claude/hooks/check-before-stop.sh` runs when the agent stops. It runs `bun run check` and reports any failure back to the agent as a system message. It does not block.
- `.claude/hooks/format-on-write.sh` runs `bunx biome format --write` on every file the agent writes.
- Commit messages follow Conventional Commits, enforced by commitlint through the `commit-msg` hook above. See [Commits](#commits).

## Branches

This repo uses [git-flow-next](https://git-flow.sh/) with the classic preset. The shared settings (tag prefix `v`, signed tags and tag messages) are in `.gitflow`. On a fresh clone, run:

```sh
git-flow init --preset=classic --defaults --main main
git-flow config sync
```

| Branch | From | Merges into | Notes |
| --- | --- | --- | --- |
| `main` | – | – | Production. Every push deploys every Worker. Never commit to it directly. |
| `develop` | `main` | – | Integration branch |
| `feature/<name>`, `bugfix/<name>` | `develop` | `develop` | `git-flow feature start <name>` / `finish` |
| `release/<name>` | `develop` | `main` (tagged) and `develop` |  |
| `hotfix/<name>` | `main` | `main` (tagged) and `develop` |  |

## Commits

- **Sign off** every commit with `git commit -s`, including git-flow finish operations.
- **Message format:** [Conventional Commits](https://www.conventionalcommits.org), enforced by commitlint (`@commitlint/config-conventional`). Validate a message before committing:

    ```sh
    printf '%s' "docs: add v1 API reference" | bunx commitlint
    ```

## Releases

Versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html) with any major version. Pre-releases are `X.Y.Z-(alpha|beta|rc).YYYYMMDD.N`: `YYYYMMDD` is the date of the tag in Asia/Jakarta, the same date as its `CHANGELOG.md` section, and `N` starts at 1 each day. Final releases are `X.Y.Z`. The first release is `0.1.0-alpha.YYYYMMDD.1`, then `-beta`, `-rc` and the final release. Each release takes exactly one step. Pre-releases may follow each other on the same day; a final release must fall on a later calendar day (Asia/Jakarta) than the previous release, and hotfixes are exempt.

1. Collect user-facing changes under `## [Unreleased]` in [`CHANGELOG.md`](CHANGELOG.md) ([Keep a Changelog](https://keepachangelog.com/en/1.1.0/)) as they land on `develop`.
2. On the release branch, move them under `## [<version>] - <YYYY-MM-DD>`, dated the day the tag is created. If the release moves to another day, change the date in the version and in the section first.
3. On the day of the release, run `bun tooling/release-gate.ts --preflight v<version>` on the release branch just before merging it into `main`. It checks the version step, the date against today in Asia/Jakarta and the changelog section, without a tag.
4. Tag `main` right after the merge with an annotated, GPG-signed tag: `git-flow release finish` and `git-flow hotfix finish` sign it and write the message from `.gitflow` (`chore(release): <version>` or `hotfix: <version>`). By hand: `git tag -s v<version> -m "chore(release): <version>"`.
5. Push the tag. CircleCI's `release-gate` job checks the signature against [`KEYS`](KEYS), the version step, the date and the changelog section, then `github-release` publishes that section as the GitHub release.

`main` deploys on push, before the gate checks the tag, so the preflight is the last check before the deploy. Merge and tag on the same Asia/Jakarta day. A hotfix is exempt from the date rule only when the tag message starts with `hotfix:` and the tagged commit's message contains `hotfix/<name>`: when a hotfix pull request is squash-merged, keep `hotfix/<name>` in the squash commit body.

## Writing docs

The docs follow one split by purpose. Each page has one purpose:

| Folder | Purpose |
| --- | --- |
| `docs/01-getting-started/` | Tutorials: from nothing to a running instance |
| `docs/02-guides/` | How-to guides: one task per page |
| `docs/03-reference/` | Reference: every option, variable, endpoint and error |
| `docs/04-explanation/` | How and why it works |

- **Names:** every file and folder under `docs/` starts with a two-digit position and a kebab-case name (`01-overview.md`). Each folder counts from `01` with no gaps; only `README.md` is exempt. To insert a page, renumber the ones after it and update their links. `tests/docsLayout.test.ts` checks the names, the numbering and every relative link and anchor.
- **Every page** starts with what it covers and when to use it, lists prerequisites, explains each step, ends with "Next steps" or "See also", and links to the previous page, the index and the next page. Add a new page to `docs/README.md`.
- **Examples** are run against the real build, and their output is pasted from that run under an "Output" label. Never use the owner's instance names: use `example.com` and the default resource names.
- **Accuracy:** describe what the code does now, and name the source files so the next editor can check them again.
- **Diagrams** are Mermaid. Validate one before committing:

    ```sh
    bunx @mermaid-js/mermaid-cli@11 -i docs/04-explanation/02-web-request-pipeline.md -o /tmp/out.md
    ```

- **API changes:** update `packages/lib/src/openapi.ts`, `apps/api/src/README.md` (served live at `GET /v1`) and `docs/03-reference/04-api-v1/` together. `tests/apiV1.test.ts`, `tests/apiV1Handlers.test.ts` and `tests/apiParams.test.ts` pin the behaviour.

## Before you push

CircleCI (`.circleci/config.yml`) runs these checks on every push, but it does not gate Workers Builds, so run them locally before merging to `main`:

```sh
bun run test
bun run check
bun run lint
bun run build
```

## Rules of thumb

- Use `bun` and `bunx` only.
- **No comments in code.** Prefer clear names. The SPDX header is the only comment a file carries.
- **Prefer Tailwind utilities** over hand-written CSS, and reuse the shared components.
- **Never hardcode content** (name, bio, links, resume). It comes from the database.
- **API changes:** breaking changes go under a new version (`/v2`). See [Writing docs](#writing-docs) for the files to update together.
- **Docs:** when behaviour changes, update the matching page in `docs/`.

## Licensing

By contributing you agree that your contribution is licensed under the license of the path it changes: AGPL-3.0-only for Idstead code and MIT OR Apache-2.0 for `packages/mdrs/**` ([LICENSING.md](LICENSING.md)). The sign-off certifies the [Developer Certificate of Origin](https://developercertificate.org). New files start with the two SPDX header lines used across the repository; files that cannot hold comments go in `REUSE.toml`. Check with `uvx reuse lint`. Contributions grant no rights in the Idstead name or marks ([TRADEMARKS.md](TRADEMARKS.md)).

## Security issues

Do not open a public issue. Follow [SECURITY.md](SECURITY.md).
