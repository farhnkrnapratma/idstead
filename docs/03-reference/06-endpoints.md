# Endpoints

Every route on the three hosts that serve traffic, with its guard. The lists were checked against the route files on 2026-10-18. To regenerate them:

```sh
rg -n "export const (GET|POST|PUT|DELETE|PATCH)" apps/web/src/routes apps/admin/src/routes -g '+server.ts'
rg --files --hidden apps/web/src/routes apps/admin/src/routes
rg -n "^app\.get" apps/api/src/index.ts
```

## idstead-api: `api.example.com` (public, read-only)

All routes are `GET`/`HEAD` (`OPTIONS` returns 204), rate-limited to 60 requests per minute per IP, read only the `public` stores, and are CORS `*`. Full reference: [API v1](04-api-v1/README.md).

| Route                                  | Handler                                       |
| -------------------------------------- | --------------------------------------------- |
| `/`                                    | 301 to `/v1`                                  |
| `/robots.txt`                          | static                                        |
| `/v1`                                  | `getRoot` (README as markdown, or JSON index) |
| `/v1/blog`                             | `getBlog` (list, or one post with `?id=`)     |
| `/v1/blog/content`                     | `getBlogContent`                              |
| `/v1/blog/comments`                    | `getBlogComments`                             |
| `/v1/blog/views`                       | `getBlogViews`                                |
| `/v1/author`                           | `getAuthor`                                   |
| `/v1/resume`                           | `getAuthor(ctx, ['resume'])`                  |
| `/v1/search`                           | `getSearch`                                   |
| `/v1/analytics`                        | `getAnalytics`                                |
| `/v1/openapi.json`, `/v1/openapi.yaml` | `openapiSpec`                                 |

## idstead-web: `example.com`

### Pages

`/`, `/projects`, `/blog`, `/blog/[slug]`, `/resume`, `/funding`, `/contact`, `/feedback`, `/privacy`, `/terms`, `/security`, `/ai-disclosure`, `/subscribe/confirm`, `/unsubscribe`. These are server loads that read the `public` stores, except that the subscribe and unsubscribe pages write through `serviceData()`. `GET /unsubscribe?token=` only stores the token in a short-lived httpOnly cookie and shows a confirm button; the page's default form action (`POST /unsubscribe`) unsubscribes. The legal pages answer 404 while their `db_legals` row is missing or empty, and the root layout returns the published ones as `legalPages`, so the footer, consent notices, Spotlight, keyboard shortcuts and the sitemap leave the others out. `/home` redirects 308 to `/`; the homepage replaces a legacy `/#section` URL with the matching page.

### Files and feeds (GET)

| Route | Notes |
| --- | --- |
| `/blog/[slug].md`, `/blog/[slug].txt` | raw post (`textformat` matcher) |
| `/[legal].md`, `/[legal].txt` | legal pages (`legal` matcher) |
| `/{icon}.png`, `/favicon.ico`, `/avatar.{webp,avif}`, `/hero.png` | identity assets, served from the hook |
| `/avatar/[hash]` | Gravatar-style lookup: `[hash]` is the SHA-256 (64 hex) or MD5 (32 hex) of the trimmed, lowercased profile email. A match serves the smallest stored avatar at least `s`/`size` pixels (default 80, at most 512); anything else, or a profile without its own avatar, answers 404. CORS `*` |
| `/static/*`, `/fonts/*`, `/logo/*` | proxied to `PUBLIC_CDN_BASE_URL` from the hook |
| `/atom.xml`, `/sitemap.xml`, `/robots.txt`, `/site.webmanifest`, `/llms.txt`, `/llms-full.txt` | metadata |
| `/pgp.asc` | the active OpenPGP public key, armored (404 when none is published) |
| `/.well-known/openpgpkey/hu/[hash]`, `/.well-known/openpgpkey/policy` | Web Key Directory (WKD) lookup for the active key, and its empty policy file |
| `/.well-known/security.txt` | RFC 9116 security contact: the profile email, `Expires` 180 days after the current UTC day, `/pgp.asc` when a key is published, `/security` when that page has content, and the canonical URL on the site origin (404 without a profile email) |
| `/.well-known/webfinger` | WebFinger (RFC 7033) for `acct:<username or published email local part>@<site host>` or the site URL: profile page, avatar and OpenID Connect issuer links, filtered by `rel`. CORS `*` |
| `/.well-known/openid-configuration`, `/.well-known/jwks.json` | OpenID Connect discovery and the public signing key; 404 without `OIDC_SIGNING_KEY`. CORS `*` |
| `/.well-known/openapi.{json,yaml}`, `/.well-known/llms.txt`, `/.well-known/api-catalog`, `/.well-known/ard.json`, `/.well-known/agent-skills/index.json`, `/.well-known/agent-skills/[name]/SKILL.md` | discovery ([API v1: discovery](04-api-v1/06-discovery.md)) |

### `/oauth/**`: OpenID Connect, CORS `*`

| Route | Methods | Guard |
| --- | --- | --- |
| `/oauth/token` | POST (`OPTIONS`) | client auth (`client_secret_basic`, `client_secret_post`, or `none` with PKCE), lockout per client and IP pair and per IP, rate limit per IP, 503 while `WRITES_FROZEN` is on. `authorization_code` with PKCE S256 and `refresh_token` with rotation; RFC 6749 error bodies |
| `/oauth/userinfo` | GET, POST (`OPTIONS`) | Bearer `at+jwt` access token whose grant is still active |
| `/oauth/revoke` | POST (`OPTIONS`) | client auth; a refresh or access token of that client revokes its grant (RFC 7009), unknown tokens answer 200 |

All three answer 404 without `OIDC_SIGNING_KEY` and are the only paths exempt from the cross-site form check (`csrfHandle`). Logic: `packages/lib/src/server/oidc/endpoints.ts`.

### `/api/ard/**`: public, CORS `*`

| Route              | Method |
| ------------------ | ------ |
| `/api/ard`         | GET    |
| `/api/ard/agents`  | GET    |
| `/api/ard/search`  | POST   |
| `/api/ard/explore` | POST   |

See [Agent Registry Discovery](05-agent-registry-discovery.md).

### `/api/internal/**`: first-party, same-origin

| Route                                         | Method | Guard                               |
| --------------------------------------------- | ------ | ----------------------------------- |
| `/api/internal/blog/comments`                 | POST   | same-origin, Turnstile, Llama Guard |
| `/api/internal/blog/comments/report`          | POST   | same-origin, Turnstile              |
| `/api/internal/blog/views`                    | POST   | same-origin                         |
| `/api/internal/feedback`                      | POST   | same-origin                         |
| `/api/internal/subscribe`                     | POST   | same-origin, Turnstile              |
| `/api/internal/subscribe/unsubscribe-request` | POST   | same-origin, Turnstile              |
| `/api/internal/contact`                       | POST   | same-origin, Turnstile              |

Details: [Public write endpoints](../04-explanation/04-public-write-endpoints.md).

## idstead-admin: `admin.example.com`

Pages: `/` (dashboard), `/new`, `/oauth/authorize` (OpenID Connect authorize and consent). Cloudflare Access covers the whole host, and the hook answers `401` to any page request without a valid Access token. Other routes: `/robots.txt` (disallow all) and the identity assets. Blog banners, images and videos are served from the CDN.

API routes authenticate themselves:

- **`blogAdmin`** checks same-origin, then calls `verifyAdminRequest`.
- **`requireAdminAuth`** calls `verifyAdminRequest` and is used together with a separate `isSameOriginRequest` check.

`verifyAdminRequest` requires a valid Cloudflare Access token (`Cf-Access-Jwt-Assertion`) and returns `401 ADMIN_AUTH_REQUIRED` otherwise. See [Admin sign-in](../04-explanation/06-admin-sign-in.md).

| Route | Methods | Guard |
| --- | --- | --- |
| `/api/internal/admin/oidc/clients` | GET, POST | `blogAdmin`; POST `action` is `create`, `update`, `rotate` or `delete` |
| `/api/internal/admin/oidc/authorize` | POST | `blogAdmin`; records consent and returns the redirect URL |
| `/api/internal/admin/posts` | GET, POST | `blogAdmin` |
| `/api/internal/admin/posts/notify` | POST | `blogAdmin` |
| `/api/internal/admin/posts/list` | GET | `blogAdmin`; every post with read time, view and comment counts |
| `/api/internal/admin/posts/draft` | GET | `blogAdmin`; `?id=` returns one post with its markdown for the editor |
| `/api/internal/admin/posts/flags` | POST | `blogAdmin`; `{id, published}` or `{id, pinned}`; publishing queues the newsletter and a render refresh like a save, and changing `published` moves the banner to the new home folder (`movePostBanner()`) |
| `/api/internal/admin/blog/content-image` | POST | `blogAdmin` |
| `/api/internal/admin/blog/content-video` | POST | `blogAdmin` (WebM only) |
| `/api/internal/admin/activity-log` | GET | `blogAdmin` |
| `/api/internal/admin/activity-log/export` | GET | `blogAdmin` |
| `/api/internal/admin/activity` | GET | `blogAdmin`, called inside `adminActivity()`; `section` is `stats`, `subscribers`, `feedback`, `feedback_history`, `reports` or `report_history` |
| `/api/internal/admin/notifications` | GET, POST | `blogAdmin`, called inside `adminActivity()` |
| `/api/internal/admin/workspace` | GET, POST | `blogAdmin`, called inside `adminWorkspace()` |
| `/api/internal/admin/settings` | GET, PUT | same-origin + `verifyAdminRequest` |
| `/api/internal/admin/profile` | GET, POST | same-origin + `requireAdminAuth` |
| `/api/internal/admin/profile/import` | POST | same-origin + `requireAdminAuth` |
| `/api/internal/admin/resume` | POST | same-origin + `requireAdminAuth` |
| `/api/internal/admin/resume/generate` | POST | same-origin + `requireAdminAuth`, called inside `processResumeGenerate()` |
| `/api/internal/admin/resume/delete` | POST | same-origin + `requireAdminAuth`, called inside `processResumeDelete()` |
| `/api/internal/admin/resume/signature` | POST, DELETE | same-origin + `requireAdminAuth`, called inside `processResumeSignature()` |
| `/api/internal/admin/openpgp-key` | POST, DELETE | same-origin + `requireAdminAuth`, called inside `processOpenPgpKey()` |
| `/api/internal/admin/author` | GET | same-origin + `requireAdminAuth`; the admin editing snapshot (profile, identity metadata, resume, skills, links, repository rules, resume document, OpenPGP key), or `?part=profile` for the profile alone |
| `/api/internal/admin/legal` | GET, POST | same-origin + `requireAdminAuth`; the privacy, security and terms pages, or `{slug, title, content}` to save one through `service.legalWriter` |
| `/api/internal/admin/projects` | POST | same-origin + `requireAdminAuth`; `{pinned, excluded}` repository names for the projects section |
| `/api/internal/admin/skills` | POST | same-origin + `requireAdminAuth` |
| `/api/internal/admin/links` | POST | same-origin + `requireAdminAuth` |
| `/api/internal/admin/mdrs-get` | POST | same-origin + `requireAdminAuth`; fetches one `get()` URL (`{ url }`, https only) with `fetchJson` and returns `{ data }` for the editor preview; `MDRS_GET_URL_INVALID` (400), `MDRS_GET_FAILED` (502) |
| `/api/internal/admin/site-settings/analytics` | GET, POST | `blogAdmin`; reads or saves the analytics provider, logs `settings.analytics` ([Analytics and consent](../04-explanation/11-analytics-and-consent.md)) |
| `/api/internal/admin/site-settings/content-license` | GET, POST | `blogAdmin`; reads or saves the site content license, logs `settings.contentLicense` ([Content licensing](../04-explanation/12-content-licensing.md)) |
| `/api/internal/admin/subscribers` | GET, POST | GET: `requireAdminAuth`; `?q&status&page` lists 25 newsletter subscribers (`service.adminSubscribers`), newest first. POST: same-origin + `requireAdminAuth`; `{ email }` records a pending subscriber and sends the confirmation link for the public site (`requestSubscription()`), logs `newsletter.subscriber_add`; `SUBSCRIBER_EXISTS` (409), `SUBSCRIBER_COOLDOWN` (429), `SUBSCRIBER_EMAIL_FAILED` (502) |
| `/api/internal/admin/subscribers/[id]` | PATCH, DELETE | same-origin + `requireAdminAuth`; PATCH `{ status: 'unsubscribed' }` unsubscribes an active subscriber, `{ status: 'active' }` reactivates an unsubscribed one that confirmed before (`SUBSCRIBER_STATUS_CONFLICT`, 409, otherwise), or `{ action: 'resend' }` resends a pending one's confirmation; DELETE removes the row. Each logs a `newsletter.subscriber_*` action without the email |
| `/api/internal/admin/comments/reply` | POST | same-origin + `requireAdminAuth` |
| `/api/internal/admin/comments/dismiss-reports` | POST | same-origin + `requireAdminAuth` |
| `/api/internal/admin/data/export` | GET | same-origin + `requireAdminAuth` |
| `/api/internal/admin/data/delete-all` | POST | same-origin + `verifyAdminRequest`, sign-in within 10 minutes, body `{"confirm":"DELETE"}` |
| `/api/internal/blog/validate-define` | POST | same-origin + `requireAdminAuth`; called by every admin MDRS editor |

## Source

- `apps/api/src/index.ts`
- `apps/web/src/routes/**`, `apps/admin/src/routes/**`
- `packages/lib/src/server/adminAuth.ts`, `blogPostAuth.ts`, `adminResume.ts`, `adminActivity.ts`, `adminWorkspace.ts` (the last two read and write through `AdminActivityStore` from `@idstead/data`)

---

[← Previous: Agent Registry Discovery](05-agent-registry-discovery.md) · [Index](../README.md) · [Next: Database schema →](07-database-schema.md)
