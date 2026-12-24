# API v1: discovery

These are the machine-readable descriptions of the API. Each one is generated from `packages/lib/src/openapi.ts` and `apps/api/src/README.md`, so changing those two files changes all of them.

## On `api.example.com`

| Path | Content |
| --- | --- |
| `GET /v1` | `apps/api/src/README.md` as `text/markdown`, the default. With `?output=json` or `Accept: application/json` it returns `{name, version, docs: "/v1", openapi: "/v1/openapi.json", endpoints: [{method, path, summary, parameters}]}`, derived from the OpenAPI paths. |
| `GET /v1/openapi.json` | OpenAPI 3.0.3, `info.version` `1.0.0`. `servers` is set to the request origin. |
| `GET /v1/openapi.yaml` | The same spec as `application/yaml; charset=utf-8`. |

Both OpenAPI files are cached with `s-maxage=300` and get an ETag.

## On `example.com`

| Path | Content |
| --- | --- |
| `/.well-known/openapi.json`, `/.well-known/openapi.yaml` | Mirror of the spec, with `servers` set from `PUBLIC_API_BASE_URL` |
| `/llms.txt`, `/.well-known/llms.txt` | Markdown index for LLM agents |
| `/llms-full.txt` | The full Markdown of every published post in one file, each with its URL, publish date and license notice (`publishedPostsMarkdown()` in `server/rawDocuments.ts`, the same assembly as `/blog/<slug>.md`) |
| `/.well-known/agent-skills/index.json` | `{skills: [{name, type: "skill-md", description, url, digest}]}`. `digest` is `sha256:<hex>` of the exact UTF-8 bytes of the SKILL.md. |
| `/.well-known/agent-skills/{name}/SKILL.md` | One skill per OpenAPI path. The name comes from the path: `/v1/blog/content` becomes `blog-content`, and `/v1` becomes `api`. |
| `/.well-known/api-catalog` | RFC 9727 linkset (`application/linkset+json`) |
| `/.well-known/ard.json` | ARD manifest `{entries}` (see [../ard.md](../05-agent-registry-discovery.md)) |

Every HTML page on `example.com` also sends these `Link` headers ([RFC 8288](https://www.rfc-editor.org/rfc/rfc8288), [RFC 9727](https://www.rfc-editor.org/rfc/rfc9727#section-3)), built by `discoveryLinks` in `packages/lib/src/server/discoveryLinks.ts`:

- `</.well-known/api-catalog>; rel="api-catalog"`
- `<https://api.example.com/v1/openapi.json>; rel="service-desc"`
- `<https://api.example.com/v1>; rel="service-doc"`
- `</.well-known/agent-skills/index.json>; rel="describedby"`
- `</.well-known/ard.json>; rel="ard"`
- `</llms.txt>; rel="describedby"`
- `</sitemap.xml>; rel="sitemap"`

## Markdown for agents

Every page on `example.com` also answers in Markdown when the request asks for it: `Accept: text/markdown`, with a weight at least as high as any `text/html`. Browsers keep getting HTML, and both representations send `Vary: Accept`.

- Posts (`/blog/{slug}`) and legal pages (`/privacy`, `/terms`, `/security`, `/ai-disclosure`) return their Markdown source, the same as their `.md` URLs.
- Every other page returns its main content converted from HTML, without navigation, footer, forms, buttons or decorative images, after a frontmatter block with the page `title` and `description`.
- The response is `Content-Type: text/markdown; charset=utf-8` with `x-markdown-tokens` (an estimate at about four characters per token) and the same `Link` headers as the HTML page.

The negotiation lives in `packages/lib/src/server/markdownNegotiation.ts` and runs as the `markdownHandle` step of `apps/web/src/hooks.server.ts`.

Every `/.well-known/*` response gets an ETag.

## Keeping it in sync

When a route, parameter or response shape changes:

1. Update the handler in `packages/lib/src/server/api/`.
2. Update `packages/lib/src/openapi.ts`. Paths are `/v1/...`.
3. Update `apps/api/src/README.md` (served at `GET /v1`) and the matching page in `docs/03-reference/04-api-v1/`.
4. Run `bun run test`. To run the live suite against a worker, see [testing](../../../CONTRIBUTING.md).

Known gaps in `openapi.ts`, as of 2026-10-15:

- No response headers are described (`ETag`, `X-RateLimit-*`, `Repr-Digest`, …).
- `404` and `405` responses are not listed per path.
- The `Author` schema is `additionalProperties: true` instead of the section shapes in [API v1: author and resume](04-author.md).

---

[← Previous: API v1: search](05-search.md) · [Index](../../README.md) · [Next: API v1: analytics →](07-analytics.md)
