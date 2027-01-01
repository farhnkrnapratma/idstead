# Workers and bindings

This page lists each Worker of an instance with its routes, bindings and triggers, as rendered into `apps/*/wrangler.jsonc` from `idstead.jsonc` with the default names. Every Worker uses `compatibility_date 2025-06-28` and `nodejs_compat`, and has observability turned on.

## Workers

| Worker | Routes | Bindings and triggers |
| --- | --- | --- |
| `idstead-web` | `example.com`, `www.example.com` (custom domains) | `ASSETS` (static assets), `AI` (Workers AI, `remote: true`), `ASSET_BUCKET` (R2 bucket `idstead-assets`), `API_RATE_LIMITER` (namespace `1001`, 60 requests per 60 s) |
| `idstead-admin` | `admin.example.com` | `ASSETS`, `ASSET_BUCKET`, `API_RATE_LIMITER` (namespace `1003`), queue producer `NEWSLETTER_QUEUE` → `idstead-newsletter` |
| `idstead-api` | `api.example.com` | `API_RATE_LIMITER` (namespace `1002`), a `Text` rule for `**/*.md` (bundles `README.md`) |
| `idstead-jobs` | none (`workers_dev: false`) | `ASSET_BUCKET`, queue producer `NEWSLETTER_QUEUE` → `idstead-newsletter`, queue consumers on `idstead-newsletter` (`max_batch_size 10`, `max_retries 5`, `dead_letter_queue idstead-newsletter-dlq`) and `idstead-newsletter-dlq` (`max_retries 0`, reports to Sentry), crons from `jobs.cron`, `jobs.hourlyCron` and `jobs.publishCron`, and an alias of `$app/env/*` to `packages/lib/src/server/workerAppEnv.ts` |

Once `cloudflare.database.id` is set, every Worker also binds the D1 database as `DB`, with migrations from `packages/data/d1/migrations`.

## Shared resources

- **D1:** one database, `cloudflare.database` in `idstead.jsonc`, shared by all four Workers.
- **R2:** one bucket, `cloudflare.assetBucket`, bound as `ASSET_BUCKET` on web, admin and jobs and wrapped by `packages/lib/src/server/r2.ts`.
- **Cloudflare Access:** one application guards the admin host.

## Cron schedules

| Field | Default | What runs |
| --- | --- | --- |
| `jobs.cron` | `17 3 * * *` | Asset cleanup, the render refresh, and the prunes of pending subscriptions and the activity log |
| `jobs.hourlyCron` | `37 * * * *` | Prune of expired lockout counters for OpenID Connect client secrets |
| `jobs.publishCron` | `* * * * *` | Publishes scheduled posts whose time has come |

## See also

- [Instance configuration](01-instance-configuration.md)
- [Deploy with Workers Builds](../02-guides/04-deploy-with-workers-builds.md)
- [Component map](../04-explanation/01-component-map.md)

---

[← Previous: Database schema](07-database-schema.md) · [Index](../README.md) · [Next: MDRS →](09-mdrs.md)
