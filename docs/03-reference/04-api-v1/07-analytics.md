# API v1: analytics

Handler: `getAnalytics` in `packages/lib/src/server/api/analytics.ts`.

## `GET /v1/analytics`

The analytics the site loads, as chosen in the admin ([Analytics and consent](../../04-explanation/11-analytics-and-consent.md)). It takes no parameters; any parameter returns `400 UNKNOWN_PARAMETER`. The response is always JSON and never contains IDs, tokens or script URLs.

```json
{ "enabled": true, "provider": "ga4", "name": "Google Analytics 4", "cookies": true }
```

| Field      | Value                                                                      |
| ---------- | -------------------------------------------------------------------------- |
| `enabled`  | `false` only for `none`                                                    |
| `provider` | `none`, `ga4`, `gtm`, `umami`, `plausible` or `cloudflare`                 |
| `name`     | Display name, `None` without analytics                                     |
| `cookies`  | `true` when the provider sets cookies, so the site shows the cookie banner |

```sh
curl "https://api.example.com/v1/analytics"
```

MDRS pages read its fields with `get('https://api.example.com/v1/analytics', '.provider')` and similar calls ([MDRS live data](../09-mdrs.md)).

## Errors

`ANALYTICS_FETCH_FAILED` (500), plus the shared errors in [API v1: errors](02-errors.md).

---

[← Previous: API v1: discovery](06-discovery.md) · [Index](../../README.md) · [Next: Agent Registry Discovery →](../05-agent-registry-discovery.md)
