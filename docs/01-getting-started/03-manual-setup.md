# Set up by hand

This page runs the same steps as the [setup script](01-setup-script.md), one command at a time. Choose it when you want to see every Cloudflare resource being created, or when the script cannot reach an API you need.

## Prerequisites

- Everything under [Prerequisites](README.md#prerequisites).
- The [environment variables](README.md#environment-variables) set in `.env` or your secret manager.

In the commands below, replace the names in angle brackets with the values from your `idstead.jsonc`. With the defaults, `<assetBucket>` is `idstead-assets`, `<newsletterQueue>` is `idstead-newsletter` and `<database>` is `idstead`.

## 1. Write the instance configuration

Copy the example file, set `domains.site` to your domain, then render the Wrangler configs from it:

```sh
cp idstead.example.jsonc idstead.jsonc
bun run configure
```

`bun run configure` writes `apps/*/wrangler.jsonc` from their templates and `idstead.jsonc`. [Change the instance configuration](../02-guides/01-change-the-instance-configuration.md) explains this step in detail.

## 2. Create the bucket and queues

The bucket holds images, banners, post content and the resume. The queue carries newsletter jobs, and the `-dlq` queue catches messages that fail too often.

```sh
bunx wrangler r2 bucket create <assetBucket>
bunx wrangler queues create <newsletterQueue>
bunx wrangler queues create <newsletterQueue>-dlq
```

## 3. Create the database

```sh
bunx wrangler d1 create <database>
```

Copy the database ID from the output into `cloudflare.database.id` in `idstead.jsonc`, render the configs again so every Worker binds the database as `DB`, then apply the schema. Run the last command from `apps/web`, whose `wrangler.jsonc` names the migrations folder:

```sh
bun run configure
cd apps/web
bunx wrangler d1 migrations apply <database> --remote
cd ../..
```

## 4. Put Cloudflare Access in front of the admin

1. In Cloudflare Zero Trust, add a self-hosted Access application for the admin host (`domains.admin`, by default `admin.example.com`) with an Allow policy for your email.
2. Copy the team domain (`<team>.cloudflareaccess.com`) into `access.teamDomain`, and the application's audience tag into `access.aud`, in `idstead.jsonc`.
3. Render the configs again:

    ```sh
    bun run configure
    ```

4. Add your email as `ADMIN_EMAILS` to the admin Worker's secrets in step 5. Without it, the admin refuses every request.

## 5. Build and deploy

Build every app:

```sh
bun run build
```

Deploy each Worker with a JSON file of its secrets. Each Worker needs only the keys it reads: `secrets.required` in `apps/api/wrangler.template.jsonc` and `apps/jobs/wrangler.template.jsonc`, and the keys in `apps/web/src/env.ts` and `apps/admin/src/env.ts`.

```sh
cd apps/api && bunx wrangler deploy --secrets-file <file> && cd ../..
cd apps/jobs && bunx wrangler deploy --secrets-file <file> && cd ../..
cd apps/web && bunx cf deploy --prebuilt --secrets-file <file> && cd ../..
cd apps/admin && bunx cf deploy --prebuilt --secrets-file <file> && cd ../..
```

Delete the secrets files when you are done.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `wrangler deploy` refuses to run | Run it from inside the app folder, not from the repository root. |
| The deploy of `api` or `jobs` fails on a missing secret | Add the key to that Worker's secrets file. |
| Workers do not see the database | `cloudflare.database.id` is empty, or you did not run `bun run configure` after setting it. |

## Next steps

- [After setup](04-after-setup.md)

---

[← Previous: Set up with an AI agent](02-ai-agent.md) · [Index](../README.md) · [Next: After setup →](04-after-setup.md)
