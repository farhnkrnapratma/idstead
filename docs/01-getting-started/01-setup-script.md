# Set up with the setup script

`bun run setup` creates and deploys a complete instance in one command. It runs as a dry run first: it checks everything and lists what it would change, without changing anything. Use this path unless you want to run every step yourself.

## Prerequisites

- Everything under [Prerequisites](README.md#prerequisites), including a signed-in Wrangler.
- The [environment variables](README.md#environment-variables) set in `.env` or in your secret manager.

## 1. Run the dry run

From the repository root:

```sh
bun run setup
```

The script asks for the site domain (when there is no `idstead.jsonc` yet) and the admin email address. Then it walks through its steps and reports what it found and what it would do. A first run often stops at the environment step, because a variable is missing:

Output:

```text
$ bun tooling/setup.ts "--answers=answers.json"
Dry run: nothing is changed. Run with "apply" to make these changes.

▸ Instance configuration
  · would write idstead.jsonc for example.com
  · would render apps/web/wrangler.jsonc
  · would render apps/admin/wrangler.jsonc
  · would render apps/api/wrangler.jsonc
  · would render apps/jobs/wrangler.jsonc

▸ Environment variables

✗ Missing: IP_SALT, PUBLIC_CDN_BASE_URL, PUBLIC_SENTRY_DSN, PUBLIC_TURNSTILE_SITE_KEY, RESEND_API_KEY, SUBSCRIBER_FROM_EMAIL, TURNSTILE_SECRET. Set them in .env or your secret manager (.env.example lists every key) and run setup again.
error: script "setup" exited with code 1
```

Fix what the dry run reports, then run it again until it reaches the end without errors.

## 2. Answer without questions (optional)

To skip the questions, for example in a script, put the answers in a JSON file:

```json
{ "domain": "example.com", "adminEmail": "you@example.com" }
```

Then pass it with `--answers`:

```sh
bun run setup --answers=answers.json
```

| Field | Type | Required | Effect |
| --- | --- | --- | --- |
| `domain` | string | no | Replaces `idstead.jsonc` with the defaults for that domain. |
| `adminEmail` | string | yes | The only email the admin portal accepts. |
| `instance` | object | no | A full instance configuration, shaped like [`idstead.jsonc`](../03-reference/01-instance-configuration.md), to change Worker, bucket or queue names too. |

Without `domain` or `instance`, the script uses the existing `idstead.jsonc`.

## 3. Apply

When the dry run is clean, make the changes:

```sh
bun run setup apply
```

To create everything but skip the build and deploy, add `--skip-deploy`:

```sh
bun run setup apply --skip-deploy
```

## What each step does

The script runs these steps in order and stops at the first one that fails. Each step checks the current state first, so a second run does only what is still missing. That makes it safe to run again after you fix an error.

1. **Instance configuration.** Writes `idstead.jsonc` from the answers and renders `apps/*/wrangler.jsonc` from it, like `bun run configure`.
2. **Environment variables.** Stops with the list of missing variables.
3. **Cloudflare account.** Checks that Wrangler is signed in.
4. **R2 bucket and queues.** Creates the asset bucket, the newsletter queue and its `-dlq` dead-letter queue when they do not exist.
5. **D1 database.** Creates the database named in `idstead.jsonc` when it does not exist, writes its ID to `idstead.jsonc`, renders the Wrangler configs again so every Worker binds it as `DB`, and applies the migrations in `packages/data/d1/migrations/`.
6. **Admin sign-in (Cloudflare Access).** Reads the Zero Trust team domain, creates a reusable Access policy that admits only `adminEmail` and a self-hosted Access application for the admin host. It writes `access.teamDomain` and `access.aud` to `idstead.jsonc`, renders the Wrangler configs again and sets `ADMIN_EMAILS` for the admin Worker. It needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, and reuses an existing application for the admin host.
7. **Build and deploy.** Builds every app and deploys the API, jobs, web and admin Workers. Each Worker's secrets are uploaded with its deploy (`wrangler deploy --secrets-file`) from a file in a private temporary folder that is deleted afterwards. Each Worker gets only the keys it reads. The custom domains in `idstead.jsonc` are attached on deploy.
8. **Next steps.** Prints what is left to do by hand, the same list as [After setup](04-after-setup.md).

## Troubleshooting

| Message or symptom | Cause | Fix |
| --- | --- | --- |
| The environment step lists missing variables | A required value is not set in the process environment. | Add it to `.env` or your secret manager, then run the dry run again. |
| The Cloudflare account step fails | Wrangler is not signed in. | Run `bunx wrangler login`, or set `CLOUDFLARE_API_TOKEN`. |
| The Access step fails with a permission error | The API token lacks the Access permissions. | Give the token `Access: Apps and Policies Write` and `Access: Organizations, Identity Providers, and Groups Read`. |
| The Access step cannot find a team domain | Zero Trust has not been opened on the account. | Open Zero Trust in the dashboard once and pick a team name. |
| The deploy of `api` or `jobs` fails on a missing secret | A key in that Worker's `secrets.required` has no value. | Set the variable, then run `bun run setup apply` again. |

## Next steps

- [After setup](04-after-setup.md)
- [Instance configuration](../03-reference/01-instance-configuration.md), to see what `idstead.jsonc` holds

---

[← Previous: Getting started](README.md) · [Index](../README.md) · [Next: Set up with an AI agent →](02-ai-agent.md)
