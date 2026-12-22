# Architecture

Low-level diagrams of how a request travels from the browser through the Cloudflare Workers to D1, R2, Cloudflare Access and the external services. Each file covers one flow. Each file ends with a **Source** list of the code it was verified against. Re-check those files when you edit a diagram.

| # | File | Covers |
| --- | --- | --- |
| 1 | [Component map](01-component-map.md) | Workers, bindings, D1, R2, Cloudflare Access, external services |
| 2 | [Web request pipeline](02-web-middleware-pipeline.md) | `apps/web/src/hooks.server.ts`, step by step |
| 3 | [Page render](03-page-render.md) | Data loading for `/`, `/blog`, `/blog/[slug]` |
| 4 | [Public write endpoints](04-public-write-endpoints.md) | Comments, views, subscribe, contact, feedback |
| 5 | [Public API worker](05-public-api.md) | Hono middleware and handler flow (endpoint reference lives in [docs/api](../04-api/README.md)) |
| 6 | [Admin sign-in](06-admin-sign-in.md) | Cloudflare Access, `accessIdentity`, `verifyAdminRequest` |
| 7 | [Publish and newsletter](07-publish-post.md) | Idempotent post save, queue, jobs consumer, Resend |
| 8 | [Image pipeline](08-asset-pipeline.md) | Encode, validate, R2 keys, serving, cleanup |
| 9 | [Database schema](09-database-schema.md) | Live tables, foreign keys, functions, cron |
| 10 | [Endpoint reference](10-endpoint-reference.md) | Every route on every host, with its guard |
| 11 | [Resume documents](11-resume-documents.md) | Resume versioning (major/minor), `resume/` files, checksums, GPG signature |
| 12 | [Identity provider](12-identity-provider.md) | WebFinger, avatar by email hash, Sign in with Idstead (OpenID Connect) |
| 13 | [Analytics and consent](13-analytics-and-consent.md) | Provider setting, head snippet, CSP, cookie banner, `get()` in legal pages |
| 14 | [Content licensing](14-content-licensing.md) | Site and post content license, banner credit, footer source link |
| 15 | [Theming](15-theming.md) | Base16 color schemes, visitor choice, custom themes, contrast |

Last verified against the code and the live database on **2026-10-15**.

## Editing

- Diagrams are Mermaid. They render on GitHub, in VS Code with a Mermaid extension, and on [mermaid.live](https://mermaid.live).
- Validate syntax before committing:

    ```sh
    bunx @mermaid-js/mermaid-cli@11 -i docs/03-architecture/02-web-middleware-pipeline.md -o /tmp/out.md
    ```

- Describe only what the code does. If a detail cannot be confirmed, leave it out rather than guess.
- To add a flow, create `16-<name>.md` with the same layout (scope line, diagram, notes, Source), then add a row above.
