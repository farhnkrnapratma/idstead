# Change the instance configuration

`idstead.jsonc` at the repository root says where your instance runs: its domains, Worker names, bucket, queue, database and cron schedules. Follow this guide to change any of them, for example to move the API to another subdomain.

## Prerequisites

- A clone of the repository with `bun install` run.
- The field you want to change, from [Instance configuration](../03-reference/01-instance-configuration.md).

Personal content (name, bio, resume, links and legal pages) never goes in this file. It lives in the database and you edit it in the admin.

## Steps

1. **Edit `idstead.jsonc`.** For example, to serve the API from `data.example.com` instead of `api.example.com`:

    ```jsonc
    {
        "domains": {
            "site": "example.com",
            "api": "data.example.com"
        }
    }
    ```

2. **Render the Wrangler configs.** Each Worker's `apps/*/wrangler.jsonc` is generated from its `wrangler.template.jsonc` and `idstead.jsonc`:

    ```sh
    bun run configure
    ```

3. **Check that the rendered files match.** `bun run check` runs the same check, so CI fails when you forget step 2:

    ```sh
    bun run configure --check
    ```

    When the files match, the command prints only its own name and exits with code 0. When one is out of date, it names the file and exits with code 1:

    Output:

    ```text
    $ bun tooling/configure.ts --check
    Out of date with idstead.jsonc: apps/api/wrangler.jsonc. Run bun run configure.
    error: script "configure" exited with code 1
    ```

4. **Commit both.** Commit `idstead.jsonc` together with the rendered `apps/*/wrangler.jsonc`. Workers Builds deploys the committed files as they are.

5. **Update matching environment variables.** A new site or API domain also changes `PUBLIC_SITE_URL` or `PUBLIC_API_BASE_URL`. See [Set environment variables and secrets](02-set-environment-variables-and-secrets.md).

## Change something every instance shares

A compatibility date or a binding is the same for every instance, so it lives in the template, not in `idstead.jsonc`. Edit `apps/<app>/wrangler.template.jsonc` and run `bun run configure`. Placeholders are whole JSON strings, such as `"{{workers.web}}"` or `"{{routes.web}}"`; `tooling/configure.ts` lists every name it fills.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `bun run configure --check` fails | A rendered `wrangler.jsonc` is out of date. Run `bun run configure` and commit the result. |
| `configure` rejects a name | Names must be lowercase letters, digits and hyphens. |
| `configure` rejects the cron schedules | `jobs.cron`, `jobs.hourlyCron` and `jobs.publishCron` must all differ: the jobs Worker tells the runs apart by schedule. |

## See also

- [Instance configuration](../03-reference/01-instance-configuration.md): every field and its default
- [Workers and bindings](../03-reference/08-workers-and-bindings.md)

---

[← Previous: After setup](../01-getting-started/04-after-setup.md) · [Index](../README.md) · [Next: Set environment variables and secrets →](02-set-environment-variables-and-secrets.md)
