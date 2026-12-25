# Documentation

This is the documentation for Idstead, a self-hostable personal site and identity home that runs on Cloudflare Workers. If you are new, start with the getting started pages. If you already run an instance and need one answer, use the tables below.

Examples use `example.com` for the site, `admin.example.com` for the admin portal and `api.example.com` for the API. Resource names are the defaults from `idstead.example.jsonc`, such as `idstead-web` and `idstead-newsletter`.

## How the docs are organized

| Section | Read it when you want to… |
| --- | --- |
| [01 Getting started](01-getting-started/README.md) | Set up a new instance from nothing |
| [02 Guides](#02-guides) | Do one task on an instance you already run |
| [03 Reference](#03-reference) | Look up an option, variable, endpoint, table or error code |
| [04 Explanation](04-explanation/README.md) | Understand how a part of Idstead works and why |

Building, testing and releasing Idstead itself is covered in [CONTRIBUTING.md](../CONTRIBUTING.md).

## 01 Getting started

| Page | Use this when |
| --- | --- |
| [Getting started](01-getting-started/README.md) | You want to know what you need and which setup path to take |
| [01 Set up with the setup script](01-getting-started/01-setup-script.md) | You want one command to create and deploy everything (recommended) |
| [02 Set up with an AI agent](01-getting-started/02-ai-agent.md) | You want Claude Code to run the setup script with you |
| [03 Set up by hand](01-getting-started/03-manual-setup.md) | You want to run every step yourself |
| [04 After setup](01-getting-started/04-after-setup.md) | The Workers are deployed and you need to finish the dashboards and add content |

## 02 Guides

| Page | Use this when |
| --- | --- |
| [01 Change the instance configuration](02-guides/01-change-the-instance-configuration.md) | You need a new domain, Worker name, bucket or cron schedule |
| [02 Set environment variables and secrets](02-guides/02-set-environment-variables-and-secrets.md) | You need to add or rotate a key, locally or on a Worker |
| [03 Add a custom color scheme](02-guides/03-add-a-custom-color-scheme.md) | You want the site in your own colors |
| [04 Deploy with Workers Builds](02-guides/04-deploy-with-workers-builds.md) | You want every push to `main` to redeploy the Workers |
| [05 Apply a database migration](02-guides/05-apply-a-database-migration.md) | A new version ships a D1 migration |
| [06 Fix newsletter delivery](02-guides/06-fix-newsletter-delivery.md) | A post was published but subscribers got no email |
| [07 Enable Sign in with Idstead](02-guides/07-enable-sign-in-with-idstead.md) | You want other apps to sign you in through your site |
| [08 Use the public API](02-guides/08-use-the-public-api.md) | You want to read posts, the author profile or search results from code |

## 03 Reference

| Page | Use this when |
| --- | --- |
| [01 Instance configuration](03-reference/01-instance-configuration.md) | You need every field of `idstead.jsonc` and its default |
| [02 Environment variables](03-reference/02-environment-variables.md) | You need every variable and binding, and which app reads it |
| [03 Color schemes](03-reference/03-color-schemes.md) | You need the base16 slots, the import formats or the color utilities |
| [04 API v1](03-reference/04-api-v1/README.md) | You need an endpoint, parameter, response shape or error code of `api.example.com/v1` |
| &nbsp;&nbsp;[Parameters](03-reference/04-api-v1/01-parameters.md) | You need the shared query parameters, aliases and output negotiation |
| &nbsp;&nbsp;[Errors](03-reference/04-api-v1/02-errors.md) | You need the error envelope and every error code |
| &nbsp;&nbsp;[Blog](03-reference/04-api-v1/03-blog.md) | You need the post list, post body, comments or views endpoints |
| &nbsp;&nbsp;[Author and resume](03-reference/04-api-v1/04-author.md) | You need the author profile or the resume in any format |
| &nbsp;&nbsp;[Search](03-reference/04-api-v1/05-search.md) | You need post search |
| &nbsp;&nbsp;[Discovery](03-reference/04-api-v1/06-discovery.md) | You need the API root, the OpenAPI spec or the discovery documents on the site |
| &nbsp;&nbsp;[Analytics](03-reference/04-api-v1/07-analytics.md) | You need the analytics settings the site loads |
| [05 Agent Registry Discovery](03-reference/05-agent-registry-discovery.md) | You need the `/api/ard/**` endpoints on the site |
| [06 Endpoints](03-reference/06-endpoints.md) | You need every route on every host, with its guard |
| [07 Database schema](03-reference/07-database-schema.md) | You need a D1 table, column, trigger or migration |
| [08 Workers and bindings](03-reference/08-workers-and-bindings.md) | You need the routes, bindings and triggers of each Worker |
| [09 MDRS](03-reference/09-mdrs.md) | You need the Markdown syntax for posts and legal pages |

## 04 Explanation

| Page | Use this when you want to know… |
| --- | --- |
| [01 Component map](04-explanation/01-component-map.md) | Which Workers, bindings and services exist and how they connect |
| [02 Web request pipeline](04-explanation/02-web-request-pipeline.md) | What the web Worker does to every request, in order |
| [03 Page render](04-explanation/03-page-render.md) | How a page loads its data |
| [04 Public write endpoints](04-explanation/04-public-write-endpoints.md) | How comments, views, subscriptions, contact and feedback are checked and stored |
| [05 Public API](04-explanation/05-public-api.md) | How the API Worker handles a request, and how API versions change |
| [06 Admin sign-in](04-explanation/06-admin-sign-in.md) | How Cloudflare Access and the admin checks protect the portal |
| [07 Publishing and the newsletter](04-explanation/07-publish-and-newsletter.md) | What happens when you save a post, and how emails reach subscribers |
| [08 Asset pipeline](04-explanation/08-asset-pipeline.md) | How images are encoded, validated, stored, served and cleaned up |
| [09 Resume documents](04-explanation/09-resume-documents.md) | How resume versions, files, checksums and signatures work |
| [10 Identity provider](04-explanation/10-identity-provider.md) | How WebFinger, avatars and OpenID Connect work |
| [11 Analytics and consent](04-explanation/11-analytics-and-consent.md) | How the analytics setting, CSP and cookie banner fit together |
| [12 Content licensing](04-explanation/12-content-licensing.md) | How site and post licenses reach the public output |
| [13 Theming](04-explanation/13-theming.md) | How color schemes reach the page and stay readable |
| [14 Security model](04-explanation/14-security-model.md) | Which trust boundaries exist and what protects each one |

## Terms

| Term | Meaning |
| --- | --- |
| Instance | One deployment of Idstead: its domains, Workers, D1 database and R2 bucket |
| Worker | A Cloudflare Worker. Each instance runs four: web, admin, API and jobs |
| Binding | A Cloudflare resource a Worker reaches through its environment, such as `DB` (D1) or `ASSET_BUCKET` (R2) |
| Worker secret | An environment variable stored on a Worker in Cloudflare and read at runtime |
| MDRS | Markdown Rich Syntax, the Markdown superset that posts and legal pages are written in |
| Owner | The one person an instance belongs to and describes |
