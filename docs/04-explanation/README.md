# Explanation

These pages explain how Idstead works and why: how a request travels from the browser through the Cloudflare Workers to D1, R2, Cloudflare Access and outside services, and which choices shape each flow. Read them when you want to understand a part before you change it. For step-by-step tasks, see the [guides](../README.md#02-guides).

Most pages center on one Mermaid diagram of one flow, followed by notes and a **Source** list of the code it was checked against. The diagrams render on GitHub, in editors with a Mermaid extension and on [mermaid.live](https://mermaid.live).

| Page | Explains |
| --- | --- |
| [01 Component map](01-component-map.md) | Workers, bindings, D1, R2, Cloudflare Access and outside services |
| [02 Web request pipeline](02-web-request-pipeline.md) | `apps/web/src/hooks.server.ts`, step by step |
| [03 Page render](03-page-render.md) | Data loading for `/`, `/blog` and `/blog/[slug]` |
| [04 Public write endpoints](04-public-write-endpoints.md) | Comments, views, subscriptions, contact and feedback |
| [05 Public API](05-public-api.md) | The API Worker's middleware and handler flow, and the versioning policy |
| [06 Admin sign-in](06-admin-sign-in.md) | Cloudflare Access, `accessIdentity` and `verifyAdminRequest` |
| [07 Publishing and the newsletter](07-publish-and-newsletter.md) | The idempotent post save, the queue, the jobs consumer and Resend |
| [08 Asset pipeline](08-asset-pipeline.md) | Image encoding, validation, R2 keys, serving and cleanup |
| [09 Resume documents](09-resume-documents.md) | Resume versions, `resume/` files, checksums and the GPG signature |
| [10 Identity provider](10-identity-provider.md) | WebFinger, avatars by email hash and Sign in with Idstead |
| [11 Analytics and consent](11-analytics-and-consent.md) | The provider setting, head snippet, CSP, cookie banner and `get()` in legal pages |
| [12 Content licensing](12-content-licensing.md) | Site and post licenses, banner credits and the footer source link |
| [13 Theming](13-theming.md) | Base16 color schemes, visitor choice, custom schemes and contrast |
| [14 Security model](14-security-model.md) | Trust boundaries, admin MFA, request integrity, data access and headers |

---

[← Previous: MDRS](../03-reference/09-mdrs.md) · [Index](../README.md) · [Next: Component map →](01-component-map.md)
