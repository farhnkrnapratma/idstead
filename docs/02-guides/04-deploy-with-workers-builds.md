# Deploy with Workers Builds

The setup script deploys every Worker once. Follow this guide to connect the Workers to your repository in [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), so every push to `main` builds and deploys them.

## Prerequisites

- An instance that was set up once, so the Workers, bucket, queues and secrets exist.
- Your fork of Idstead on GitHub or GitLab, with `idstead.jsonc` and the rendered `apps/*/wrangler.jsonc` committed.
- Access to **Workers & Pages** in the Cloudflare dashboard.

## 1. Connect each Worker

In the dashboard, open each Worker, go to **Settings → Builds** and connect it to your repository with these values. Every Worker uses root directory `/`, so the whole Bun workspace installs from the root `bun.lock`. The commands change into the app first, because `wrangler deploy` refuses to run from a workspace root.

| Worker | Build command | Deploy command |
| --- | --- | --- |
| `idstead-web` | `cd apps/web && bun run build` | `cd apps/web && bunx cf deploy --prebuilt` |
| `idstead-admin` | `cd apps/admin && bun run build` | `cd apps/admin && bunx cf deploy --prebuilt` |
| `idstead-api` | `cd apps/api && bun run build` | `cd apps/api && bunx wrangler deploy` |
| `idstead-jobs` | `cd apps/jobs && bun run build` | `cd apps/jobs && bunx wrangler deploy` |

Set the production branch to `main` and turn on build caching.

## 2. Set the watch paths

Watch paths stop a push from redeploying Workers it does not touch. Add `package.json`, `bun.lock` and `bunfig.toml` to every Worker, plus:

| Worker | Watch paths |
| --- | --- |
| `idstead-web` | `apps/web/*`, `packages/{lib,data,domain,ui}/*`, `packages/mdrs/{core,dom}/*`, `tooling/cloudflareConfig.ts` |
| `idstead-admin` | `apps/admin/*`, `packages/*`, `tooling/cloudflareConfig.ts` |
| `idstead-api` | `apps/api/*`, `packages/{lib,data,domain}/*`, `packages/mdrs/core/*` |
| `idstead-jobs` | `apps/jobs/*`, `packages/{lib,data,domain}/*`, `packages/mdrs/core/*` |

When a Worker starts importing another package, add that package to its watch paths, or changes to it will not redeploy the Worker.

## 3. Push to `main`

Run the checks locally first. CI runs them too, but it does not gate Workers Builds:

```sh
bun run test
bun run check
bun run lint
```

Then merge to `main`. Each connected Worker whose watch paths changed builds and deploys. Workers Builds does not touch the Worker secrets, so the production keys stay as they are.

## 4. Check the deploy

1. Look for errors in Workers observability or in Sentry, filtered by `PUBLIC_SENTRY_ENVIRONMENT`.
2. Smoke-test the public API:

    ```sh
    curl -I https://api.example.com/v1/blog
    ```

    It should answer `200` with `ETag` and `X-RateLimit-*` headers.

## Add preview deployments (optional)

The setup above deploys from `main` only, so other branches deploy nothing. To add previews:

1. Create a branch trigger per Worker.
2. Give previews their own variables: Cloudflare's dummy Turnstile keys and `PUBLIC_SENTRY_ENVIRONMENT=preview`.

`*.workers.dev` hosts and `preview` deployments are served with `noindex` and a disallow-all `robots.txt`, so search engines skip them.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| The deploy step fails with "workspace root" | The deploy command must start with `cd apps/<app>`. |
| A change to a package did not redeploy a Worker | Add the package to that Worker's watch paths. |
| The activity log has no IPs and every visitor shares one rate limit | The zone's **Remove visitor IP headers** Managed Transform (Rules → Settings) is on. Turn it off: it strips `CF-Connecting-IP`, which the Workers read. |
| New code fails on a missing column or table | Apply the migration before deploying the code that needs it. See [Apply a database migration](05-apply-a-database-migration.md). |

## See also

- [Workers and bindings](../03-reference/08-workers-and-bindings.md)
- [Set environment variables and secrets](02-set-environment-variables-and-secrets.md)

---

[← Previous: Add a custom color scheme](03-add-a-custom-color-scheme.md) · [Index](../README.md) · [Next: Apply a database migration →](05-apply-a-database-migration.md)
