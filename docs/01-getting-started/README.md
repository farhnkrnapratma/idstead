# Getting started

These pages take you from an empty Cloudflare account to a running Idstead instance on your own domain: a public site, an admin portal, a public API and a background jobs Worker. Read this page first. It lists what you need. Then pick one of the three setup paths.

## What you get

When setup finishes, your domain serves four Cloudflare Workers that share one D1 database and one R2 bucket:

| Host | Worker | What it serves |
| --- | --- | --- |
| `example.com` | `idstead-web` | The public site: profile, blog, projects, resume, legal pages and feeds |
| `admin.example.com` | `idstead-admin` | The admin portal, behind Cloudflare Access |
| `api.example.com` | `idstead-api` | The read-only public API at `/v1` |
| none | `idstead-jobs` | Newsletter delivery, scheduled posts and nightly cleanup |

[Component map](../04-explanation/01-component-map.md) shows how they connect.

## Prerequisites

You need all of these, whichever setup path you take:

- **[Bun](https://bun.com/)** 1.5 or later, and a clone of this repository with its dependencies installed:

    ```sh
    git clone https://github.com/farhnkrnapratma/idstead.git
    cd idstead
    bun install
    ```

- **A Cloudflare account** with your domain added as a zone, and Wrangler signed in. Run `bunx wrangler login`, or set `CLOUDFLARE_API_TOKEN` in the environment.
- **Cloudflare Zero Trust** on the same account. The Free plan is enough. Its Access feature guards the admin portal. Open Zero Trust once in the dashboard and pick a team name before you run setup.
- **A Turnstile widget** for the contact form, comments and subscriptions.
- **A Resend account** with a verified sending domain, for confirmation emails, the contact form and the newsletter.
- **A Sentry project** for error reports. The API and jobs Workers refuse to deploy without their Sentry DSN, Resend key and sender address.

## Environment variables

Setup reads every value from the process environment. Bun loads a `.env` file in the repository root automatically, so the simplest start is to copy the example file and fill it in:

```sh
cp .env.example .env
```

A secret manager works too, as long as it starts the command, for example `phase run --env prod -- bun run setup`. [Set environment variables and secrets](../02-guides/02-set-environment-variables-and-secrets.md) explains both ways.

Setup needs these values:

| Variables | What to put there |
| --- | --- |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | A token with `Access: Apps and Policies Write` and `Access: Organizations, Identity Providers, and Groups Read`, and your account ID. Setup uses them to create the Access application in front of the admin. Without them, create that application by hand, as [Set up by hand](03-manual-setup.md) describes. |
| `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET` | The site key and secret of your Turnstile widget. |
| `IP_SALT` | A long random string, for example the output of `openssl rand -hex 32`. Keep it stable: it salts the hashed IP addresses the site stores. |
| `RESEND_API_KEY`, `SUBSCRIBER_FROM_EMAIL` | Your Resend API key and the address emails are sent from. |
| `PUBLIC_SENTRY_DSN` | The DSN of your Sentry project. `PUBLIC_SENTRY_ENVIRONMENT` defaults to `production`. |
| `PUBLIC_CDN_BASE_URL` | The public origin that serves the R2 bucket's files, such as an R2 custom domain. The site proxies static files and images from it. |
| `PUBLIC_SITE_URL`, `PUBLIC_API_BASE_URL` | Optional. They default to `https://<site domain>` and `https://<api domain>` from `idstead.jsonc`. |

Setup also passes on these optional values when they are set:

- `GITHUB_PAT` fills the projects section with the public repositories of the token's owner.
- `PUBLIC_STATUS_PAGE_HOST` and `PUBLIC_STATUS_PAGE_CODE` add a status badge to the footer.

You choose an analytics provider later, in the admin. [Environment variables](../03-reference/02-environment-variables.md) lists every variable.

## Choose a setup path

All three paths run the same steps and end in the same place:

| Path | Choose it when |
| --- | --- |
| [Set up with the setup script](01-setup-script.md) | You want one command that checks everything first, then creates and deploys the instance. Recommended. |
| [Set up with an AI agent](02-ai-agent.md) | You use Claude Code and want it to run the setup script with you. |
| [Set up by hand](03-manual-setup.md) | You want to see and run each Cloudflare step yourself. |

## Next steps

- [Set up with the setup script](01-setup-script.md)
- [After setup](04-after-setup.md), once the Workers are deployed

---

[Index](../README.md) · [Next: Set up with the setup script →](01-setup-script.md)

---

[Index](../README.md) · [Next: Set up with the setup script →](01-setup-script.md)
