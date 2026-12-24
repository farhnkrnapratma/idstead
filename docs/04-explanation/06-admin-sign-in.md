# Admin sign-in

How the owner signs in at `admin.example.com`, and how pages and API calls are authorized afterwards. Idstead stores no passwords, authenticator secrets or passkeys: a [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/) self-hosted application covers the whole admin host, and the admin Worker checks the token Access adds to every request.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant CA as Cloudflare Access
    participant IdP as Login method (Cloudflare account, one-time PIN, …)
    participant HK as idstead-admin hooks
    participant EP as /api/internal/admin/**

    B->>CA: GET https://admin.example.com/
    alt no CF_Authorization cookie for the app
        CA-->>B: 302 to <team>.cloudflareaccess.com
        B->>IdP: sign in, then the MFA the policy requires
        IdP-->>CA: identity
        CA->>CA: policy "Idstead owner": email = owner
        CA-->>B: 302 back with the CF_Authorization cookie
    end
    B->>CA: GET / (cookie)
    CA->>HK: request + Cf-Access-Jwt-Assertion (RS256 JWT)
    HK->>HK: accessIdentity(): signature from <team>/cdn-cgi/access/certs,<br/>iss = https://<team>, aud = ACCESS_AUD, exp, type = app,<br/>email in ADMIN_EMAILS
    alt no valid identity
        HK-->>B: 401 text/plain (noindex, no-store)
    else
        HK-->>B: dashboard (noindex, no-store)
    end

    Note over B,EP: Admin API calls are same-origin fetches; Access adds the same header
    B->>EP: fetch with the cookie (no Authorization header)
    EP->>EP: isSameOriginRequest, else 403
    EP->>EP: requireAdminAuth() / blogAdmin() → verifyAdminRequest()
    alt no valid identity
        EP-->>B: 401 ADMIN_AUTH_REQUIRED
    else
        EP-->>B: result; activity log actor = the Access email
    end
```

## Rules

- **Fail closed:** without `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` and `ADMIN_EMAILS` a deployed admin refuses every request. The first two come from `access` in `idstead.jsonc` through `bun run configure`; `ADMIN_EMAILS` is a Worker secret that setup sets, so even a loosened Access policy admits only the listed emails.
- **Local development:** only a `vite dev` build (`import.meta.env.DEV`) on `localhost`, `127.0.0.1` or `[::1]`, with no Access settings, signs in as `admin@localhost`. A production build never does.
- **MFA:** Access enforces it, not Idstead. Enroll the second factor first at `https://<team>.cloudflareaccess.com/AddMfaDevice`, then require two-factor authentication in the Access policy or the Zero Trust settings, or rely on the two-factor authentication of the Cloudflare account when the login method is Cloudflare. The OpenID Connect consent page relies on the same rule.
- **Fresh sign-in:** `authTime` is the Access token's `iat`. Deleting all site data needs a token issued in the last 10 minutes and the typed confirmation `DELETE`; otherwise it answers `403 ADMIN_REAUTH_REQUIRED`.
- **Expired session:** Access redirects a fetch to its login page. `adminFetch()` (`apps/admin/src/lib/adminClient.ts`) uses `redirect: 'manual'` and turns the redirect or a `401` into "Your admin session has expired", so unsaved edits stay on the page; signing in again in another tab restores the session.
- **Sign-out:** `/cdn-cgi/access/logout`. Access revokes the user's session for every application on the team, so the Cloudflare One Client (WARP) enrolled through the same identity provider can sign out too. Keep the WARP enrollment and the admin application on the same identity provider and session settings, or check the Cloudflare One Client session duration in Zero Trust. Sessions and login methods are managed in Cloudflare Zero Trust.
- **Lockout:** `packages/lib/src/server/secretLockout.ts` counts failed OpenID Connect client secrets in `db_lockout_failures`. Admin sign-in has no password, so there is nothing else to lock out.
- **Page responses:** every admin response gets `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`.

## Source

- `apps/admin/src/hooks.server.ts`, `apps/admin/src/routes/(admin)/+layout.server.ts`
- `packages/lib/src/server/accessAuth.ts`, `adminAuth.ts`, `blogPostAuth.ts`, `adminRequest.ts` (`requireAdminAuth`, `adminServices`, `logAdminActivity`)
- `apps/admin/src/lib/adminClient.ts`
- `tooling/setup.ts` (`adminAccess`), `tooling/setup/plan.ts`

---

[← Previous: Public API](05-public-api.md) · [Index](../README.md) · [Next: Publishing and the newsletter →](07-publish-and-newsletter.md)
