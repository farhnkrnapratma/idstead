---
paths:
    - apps/admin/**
---

# Admin (`apps/admin`)

- Pages live in the `(admin)` route group at the host root: `/` (dashboard), `/new`, `/oauth/authorize`. Cloudflare Access covers the whole host; `src/hooks.server.ts` verifies the `Cf-Access-Jwt-Assertion` token (`#lib/server/accessAuth.ts`) and answers `401` to pages without one. Idstead has no login page, password, TOTP or passkey code: MFA and sessions are Access settings. Sign-out is `/cdn-cgi/access/logout`.
- API routes verify the same token through `requireAdminAuth`/`blogAdmin` (`verifyAdminRequest`); the activity log actor is the Access email. Browser code calls them with `adminFetch`/`adminRequest` (`src/lib/adminClient.ts`): same-origin fetches without an `Authorization` header that report an expired Access session instead of reloading the page.
- The token's email must be in `ADMIN_EMAILS`. Without `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` and `ADMIN_EMAILS` only `vite dev` on a loopback host signs in, as `admin@localhost`. Every response is `noindex` and `no-store`; `robots.txt` disallows everything; `app.html` sets `data-admin-page="true"`.
- `/api/internal/admin/**` keeps its paths. Links to public pages use the author profile's `siteUrl`.
- The **Subscribers** tab (`SubscribersWorkspace.svelte`) lists, searches and filters newsletter subscribers through `/api/internal/admin/subscribers`. Adding an email sends the same double opt-in link as the public form (`requestSubscription()` in `packages/lib/src/server/subscriptionRequest.ts`), pending rows can get the link again, active rows can be unsubscribed, unsubscribed rows that confirmed before can be reactivated (one that never confirmed gets a new confirmation instead), and Delete removes the row. The admin path stores no user agent or IP hash, and the daily prune deletes only pending rows that never confirmed or unsubscribed, seven days after their last confirmation email.
- Publishing a post enqueues a newsletter queue message (`NEWSLETTER_QUEUE` binding); without the binding it delivers in the request. Manual re-sends stay synchronous.
- The post editor's **Publish at** field schedules a draft: the admin picks a date and time in the browser's time zone (`apps/admin/src/lib/publishSchedule.ts`) and the save sends the UTC instant as `publishAt`. The post list marks scheduled drafts with a calendar badge showing the local time. The jobs Worker publishes them ([Save / Publish a Post](../../docs/03-architecture/07-publish-post.md)).
- Settings → Site → **Analytics & cookies** (`AnalyticsSettings.svelte`, section `site` in `adminUrl.ts`) saves the site's analytics provider through `/api/internal/admin/site-settings/analytics`; the public site reads it from D1, so no deploy is needed.
- Settings → Site → **Content license** (`ContentLicenseSettings.svelte`, section `site`) saves the site content license through `/api/internal/admin/site-settings/content-license`; the post editor sets a per-post license and banner credit (`PostLicenseFields.svelte`) ([Content licensing](../../docs/03-architecture/14-content-licensing.md)).
- Settings → Site → **Theme** (`SiteThemeSettings.svelte`, section `site`) saves the default light and dark color schemes and up to 12 custom base16 schemes through `/api/internal/admin/site-settings/theme` ([Theming](../../docs/03-architecture/15-theming.md)).
