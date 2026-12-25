# Enable Sign in with Idstead

Your instance can act as an OpenID Connect provider, so other apps can offer "Sign in with Idstead" and sign you in through your own site. It is off until you give the web Worker a signing key. Follow this guide to turn it on and connect your first app.

## Prerequisites

- A deployed instance and access to its admin portal.
- Wrangler signed in to the account that runs the Workers.
- An app that supports OpenID Connect with the authorization code flow and PKCE, and its redirect URI.

## 1. Generate a signing key and store it

The provider signs its tokens with a private P-256 key. `tooling/oidc-key.ts` prints a new key as a JSON Web Key. Pipe it straight into the web Worker's secrets, so it never appears on screen or in a file:

```sh
bun tooling/oidc-key.ts | bunx wrangler secret put OIDC_SIGNING_KEY --name idstead-web
```

The key has this shape. The private part `d` is what you must keep secret:

Output:

```json
{"kty":"EC","crv":"P-256","x":"5RaXKzCYG6WCC9ffCScVhCHSSmqOJFGfhKAPamkn_u4","y":"_J1IptVU-XAsqOsgxHpGKr9BlLLbYdXrmXcvDIG6CY4","d":"\u2026private\u2026"}
```

The key lives only in the web Worker's secrets: never in D1, never in the data export.

## 2. Turn on the consent page on the admin host

Authorize and consent run on the admin host, where your admin session lives. Set `OIDC_ENABLED` there, so the admin Worker never needs the key:

```sh
bunx wrangler secret put OIDC_ENABLED --name idstead-admin
```

Enter `1` when Wrangler prompts. The setup script sets this for you whenever `OIDC_SIGNING_KEY` is present.

## 3. Check the discovery document

```sh
curl https://example.com/.well-known/openid-configuration
```

It answers `200` with your issuer and endpoints. Before step 1 it answers `404`.

## 4. Register the app

In the admin, go to **Identity → Connected apps** and choose **Register app**:

1. Fill in **App name** and **Redirect URIs**. Redirect URIs match exactly and must use `https`, or `http` on `localhost`, `127.0.0.1` or `[::1]`.
2. Leave **Confidential app** on for a server-side app: it authenticates with a client secret (`client_secret_basic` or `client_secret_post`). Turn it off for a browser or mobile app, which has no secret and relies on PKCE alone.
3. Register the app. Copy the **Client ID**, and for a confidential app the **Client secret**: the secret is shown only once.

## 5. Configure the app

Give the app these values:

| Setting | Value |
| --- | --- |
| Discovery URL | `https://example.com/.well-known/openid-configuration` |
| Client ID | From step 4 |
| Client secret | From step 4, confidential clients only |
| Redirect URI | Exactly as registered |
| Scopes | `openid`, plus any of `profile`, `email`, `offline_access` |
| PKCE | `S256` (required) |

The first time you sign in, your admin host shows a consent page listing the requested scopes. After you allow it, the app gets an ID token for you, the owner.

## Revoke an app

**Identity → Connected apps → Apps with access** revokes a grant with its refresh tokens. Deleting the app revokes all of its grants.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `/.well-known/openid-configuration` answers `404` | `OIDC_SIGNING_KEY` is missing on `idstead-web`. Repeat step 1. |
| The authorize page shows an error instead of redirecting | The client ID is unknown, or the redirect URI does not match the registered one exactly. |
| The app gets `login_required` | You are not signed in to the admin. Sign in through Cloudflare Access, then try again. |
| Every token stopped working | The signing key was rotated. ID and access tokens signed with the old key end; refresh tokens keep working. |

## See also

- [Identity provider](../04-explanation/10-identity-provider.md): flows, scopes, tokens and protections

---

[← Previous: Fix newsletter delivery](06-fix-newsletter-delivery.md) · [Index](../README.md) · [Next: Use the public API →](08-use-the-public-api.md)
