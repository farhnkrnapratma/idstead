# Set environment variables and secrets

Idstead reads API keys, salts and service URLs from environment variables. Locally they come from a `.env` file or a secret manager. In production each Worker reads its own copy as Worker secrets. Follow this guide to add a value or rotate one.

## Prerequisites

- The variable name and which Workers read it, from [Environment variables](../03-reference/02-environment-variables.md).
- For production changes: Wrangler signed in to the account that runs the Workers.

## Set a value for local work

1. Copy the example file once:

    ```sh
    cp .env.example .env
    ```

2. Set the value in `.env`:

    ```sh
    PUBLIC_SITE_URL=http://localhost:5173
    ```

Every app reads that one file: the Vite configs point their env folder at the repository root, and Bun loads it for tests and scripts. Never commit `.env`. The pre-commit hook scans staged files for secrets.

## Use a secret manager instead of `.env`

A secret manager works as long as it starts the process, so the variables reach it. With [Phase](https://phase.dev):

```sh
phase run --env dev -- bun run dev
phase run --env prod -- bun run setup
```

## Set or rotate a Worker secret

In production each Worker reads its variables as Worker secrets at runtime, never at build time. To change one, put the new value on every Worker that reads it:

```sh
bunx wrangler secret put RESEND_API_KEY --name idstead-jobs
bunx wrangler secret put RESEND_API_KEY --name idstead-web
bunx wrangler secret put RESEND_API_KEY --name idstead-admin
```

Wrangler prompts for the value, so it never lands in your shell history. The new value takes effect on the next request; no redeploy is needed.

To list the keys a Worker has (names only, never values):

```sh
bunx wrangler secret list --name idstead-jobs
```

## Let a secret manager own the Worker secrets

A secret manager can also sync the Worker secrets. With Phase, give each Worker a folder such as `/workers/web` that references the root values (`PUBLIC_SITE_URL = ${PUBLIC_SITE_URL}`), and sync each folder to its Worker.

The sync is one-way and the secret manager is authoritative: a key missing from a folder is removed from the Worker. From then on, change values only in the secret manager, never in the Cloudflare dashboard.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `wrangler deploy` fails for `api` or `jobs` with a missing secret | A key in that Worker's `secrets.required` has no value on the Worker. Set it with `wrangler secret put`. |
| A value changed in the dashboard came back | A secret manager syncs that Worker and overwrote it. Change it in the secret manager. |
| The app throws because `PUBLIC_SITE_URL` or `PUBLIC_API_BASE_URL` is missing | Both are required everywhere. Set them in `.env` or on the Worker. |
| The admin answers `401` to everything | `ADMIN_EMAILS` is missing on `idstead-admin`. Set it to your admin email. |

## See also

- [Environment variables](../03-reference/02-environment-variables.md): every variable and binding

---

[← Previous: Change the instance configuration](01-change-the-instance-configuration.md) · [Index](../README.md) · [Next: Add a custom color scheme →](03-add-a-custom-color-scheme.md)
