# Instance configuration

This page lists every field of `idstead.jsonc`, the file at the repository root that says where an instance runs. To change a field, follow [Change the instance configuration](../02-guides/01-change-the-instance-configuration.md).

`bun run configure` renders each `apps/*/wrangler.jsonc` from `apps/*/wrangler.template.jsonc` and this file. The rendered files are committed, so Workers Builds deploys them as they are. `bun run check` runs `bun run configure --check` first and fails when a rendered file no longer matches `idstead.jsonc` or its template.

Personal content (name, bio, resume, links, legal pages) never goes in this file. It lives in the database and is edited in the admin.

## Fields

Only `domains.site` is required. Every other field has a default. `idstead.example.jsonc` lists all of them.

| Field | Default | Used for |
| --- | --- | --- |
| `domains.site` | (required) | Public site route of the web Worker |
| `domains.admin` | `admin.<site>` | Admin Worker route |
| `domains.api` | `api.<site>` | API Worker route |
| `domains.redirectWww` | `true` | Adds the `www.<site>` route; the web Worker redirects it to the apex |
| `cloudflare.workers.web`, `.admin`, `.api`, `.jobs` | `idstead-web`, `idstead-admin`, `idstead-api`, `idstead-jobs` | Worker names |
| `cloudflare.assetBucket` | `idstead-assets` | R2 bucket bound as `ASSET_BUCKET` |
| `cloudflare.newsletterQueue` | `idstead-newsletter` | Newsletter queue. The dead-letter queue is the same name plus `-dlq`, and the jobs Worker recognizes it by that suffix |
| `cloudflare.database.name` | `idstead` | D1 database bound as `DB` |
| `cloudflare.database.id` | none | The D1 database ID. Every Worker gets the `DB` binding, with migrations from `packages/data/d1/migrations`, only once this is set, so an instance without a D1 database still deploys. |
| `cloudflare.rateLimitNamespaces.web`, `.api`, `.admin` | `1001`, `1002`, `1003` | `API_RATE_LIMITER` namespace IDs |
| `jobs.cron` | `17 3 * * *` | Daily cleanup, render refresh and the pending-subscription and activity log prunes |
| `jobs.hourlyCron` | `37 * * * *` | Hourly prune of expired lockout counters (failed OpenID Connect client secrets). |
| `jobs.publishCron` | `* * * * *` | Publishes scheduled posts whose time has come. The three `jobs.*` schedules must differ: the jobs Worker tells the runs apart by schedule (`HOURLY_CRON`, `PUBLISH_CRON`). |
| `access.teamDomain`, `access.aud` | none | Cloudflare Access application that guards the admin host: the Zero Trust team domain (`<team>.cloudflareaccess.com`) and the application's audience tag. Rendered into the admin Worker as `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD`. `bun run setup` fills them; without them a deployed admin refuses every request. |
| `source` | none | `https://` URL of the source code this instance runs. Rendered into the web Worker as `SOURCE_URL`; the footer links to it. If you run a modified Idstead, point it at your public repository: the AGPL-3.0 requires offering the source to visitors ([LICENSING.md](../../LICENSING.md)). |

Names must be lowercase letters, digits and hyphens. `packages/domain/src/instance.ts` validates the file and fills the defaults.

## Example

The smallest valid file sets only the site domain. Every other field takes its default:

```jsonc
{
    "domains": { "site": "example.com" }
}
```

`idstead.example.jsonc` lists every field with its default value.

## Related environment variables

Values that are not part of the Worker topology are environment variables, not fields here: `PUBLIC_SITE_URL`, `PUBLIC_API_BASE_URL`, the status page and the Sentry project. Analytics are chosen in the admin. See [Environment variables](02-environment-variables.md).

## See also

- [Change the instance configuration](../02-guides/01-change-the-instance-configuration.md)
- [Workers and bindings](08-workers-and-bindings.md)

---

[← Previous: Use the public API](../02-guides/08-use-the-public-api.md) · [Index](../README.md) · [Next: Environment variables →](02-environment-variables.md)
