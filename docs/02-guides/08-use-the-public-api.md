# Use the public API

Every instance serves a read-only REST API at `api.example.com/v1`. It needs no key, so any script, site or agent can read your published posts, author profile, resume and search results. Follow this guide to make your first requests and handle the responses well.

## Prerequisites

- `curl`, or any HTTP client.
- A running instance. The outputs below come from a local API Worker with test data; to run one yourself, see [Local setup](../../CONTRIBUTING.md#local-setup).

The examples use `https://api.example.com`. Against a local Worker, use `http://localhost:8787`.

## 1. Read the API description

`GET /v1` returns a short Markdown guide to the API, generated from the live code:

```sh
curl https://api.example.com/v1
```

The first lines of the output, from a local Worker configured for `example.com`:

Output:

```markdown
# Public REST API (v1)

Public, read-only endpoints at `http://api.example.com/v1/`. No authentication is required. This document is served live at `GET /v1` as `text/markdown`; send `Accept: application/json` (or `?output=json`) for a JSON index of the endpoints instead. The full machine-readable spec is at `/v1/openapi.json` and `/v1/openapi.yaml` (also mirrored at `/.well-known/openapi.json`).

**Base URL**: `http://api.example.com`. Every endpoint accepts `GET`, `HEAD` and `OPTIONS` only.
```

The full OpenAPI description is at `/v1/openapi.json` and `/v1/openapi.yaml`.

## 2. List posts

`GET /v1/blog` returns published posts, newest first. `limit` (or `n`) sets the page size, up to 100:

```sh
curl "https://api.example.com/v1/blog?limit=1"
```

The response is one line of JSON, shown here formatted:

Output:

```json
{
    "data": [
        {
            "id": "c2c28b35ffefb573dc8ae3cbd0decfef3cd9aee92fc2edbd817b078be77a9493",
            "slug": "seed-7-cupiditas-conscendo-vetus-triduana-vociferor",
            "title": "Cupiditas conscendo vetus triduana vociferor",
            "excerpt": "Expedita varietas tertius argentum color carpo tam. Molestiae tempus utor.",
            "tags": [
                "tune-up",
                "conservative",
                "basket",
                "release"
            ],
            "collaborators": [],
            "created_at": "2026-12-24T12:48:35.261Z",
            "updated_at": "2026-12-24T12:48:35.261Z"
        }
    ],
    "pagination": {
        "page": 1,
        "limit": 1,
        "total": 8,
        "totalPages": 8,
        "hasNextPage": true,
        "hasPrevPage": false
    }
}
```

Use `pagination.hasNextPage` and the `page` parameter to walk through all posts.

## 3. Read one post's body

Pass a post's `id` to `/v1/blog/content`. The `id` can be the full ID, a unique prefix of at least 7 characters, or the slug:

```sh
curl "https://api.example.com/v1/blog/content?id=c2c28b3"
```

The default output is the post's Markdown. Add `output=txt` for plain text, or `output=json` for the body inside JSON. Most endpoints accept the same `output` parameter or an `Accept` header; see [API v1: parameters](../03-reference/04-api-v1/01-parameters.md#output-negotiation).

## 4. Search

`GET /v1/search` matches post titles and excerpts. `n` sets the page size, up to 20:

```sh
curl "https://api.example.com/v1/search?q=the&n=3"
```

Output, formatted:

```json
{
    "query": "the",
    "data": [
        {
            "type": "post",
            "id": "e3e94bdabefc5a4fe0fe3ce0f6efeacc7c0d521f7f16bb7ddd50d0dbebf7a8ad",
            "title": "Beatae abstergo approbo velut utilis patria pauci",
            "subtitle": "Dapifer caritas totus thermae sub cernuus officia contra.",
            "url": "/blog/seed-9-beatae-abstergo-approbo-velut-utilis-patria-pauci"
        },
        {
            "type": "post",
            "id": "6c00c72ba4d11bbeffb7b5910fcf8335cfe6facd957a0210cfa2aa398dd08dbc",
            "title": "Desolo neque depromo autus suppono cicuta",
            "subtitle": "Theologus sol subvenio theatrum validus confero coruscus. Nesciunt adeptio deleniti.",
            "url": "/blog/seed-3-desolo-neque-depromo-autus-suppono-cicuta"
        }
    ],
    "pagination": {
        "page": 1,
        "limit": 3,
        "returned": 2,
        "hasMore": false
    }
}
```

Request the next `page` until `hasMore` is `false`. A query shorter than 2 characters returns an empty `data` array, not an error.

## 5. Cache with ETags

Every `200` response except a PDF carries a strong `ETag`, the SHA-256 of the body. Read it from the headers:

```sh
curl -sI "https://api.example.com/v1/blog?limit=1"
```

Output:

```http
HTTP/1.1 200 OK
Content-Type: application/json
Access-Control-Allow-Origin: *
Cache-Control: public, max-age=0, s-maxage=60, must-revalidate
ETag: "53e039a3370f0707864574f9dbe5e2950d0078849418135f8e13357ffee22a79"
Vary: Accept
Access-Control-Expose-Headers: ETag, Link, X-Request-ID, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After, X-Checksum-SHA256, Repr-Digest, Content-Disposition
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 54
X-RateLimit-Reset: 1798127435
X-Request-ID: 985baaae-3083-4f5d-a364-94c7252bce33
X-Robots-Tag: index, follow
```

Send it back in `If-None-Match`. When nothing changed, the API answers `304 Not Modified` with no body, so you skip the download:

```sh
curl -si -H 'If-None-Match: "53e039a3370f0707864574f9dbe5e2950d0078849418135f8e13357ffee22a79"' "https://api.example.com/v1/blog?limit=1"
```

Output:

```http
HTTP/1.1 304 Not Modified
Content-Type: application/json
Access-Control-Allow-Origin: *
Cache-Control: public, max-age=0, s-maxage=60, must-revalidate
ETag: "53e039a3370f0707864574f9dbe5e2950d0078849418135f8e13357ffee22a79"
Vary: Accept
Access-Control-Expose-Headers: ETag, Link, X-Request-ID, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After, X-Checksum-SHA256, Repr-Digest, Content-Disposition
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 53
X-RateLimit-Reset: 1798127441
X-Request-ID: d974f7a1-6066-4497-8e76-a3e926c8f201
X-Robots-Tag: index, follow
```

## 6. Handle errors and the rate limit

Every error uses one envelope with a stable `code` you can switch on. `-i` shows the headers too:

```sh
curl -si "https://api.example.com/v1/blog?id=nope"
```

Output:

```http
HTTP/1.1 404 Not Found
Content-Length: 119
Content-Type: application/json; charset=utf-8
Access-Control-Allow-Origin: *
Cache-Control: no-store
Access-Control-Expose-Headers: X-Request-ID, Retry-After
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 55
X-RateLimit-Reset: 1798127435
X-Request-ID: 7ece297a-4c9c-470b-9a9d-8c5eff0a5506

{"error":{"code":"BLOG_POST_NOT_FOUND","message":"Blog post not found.","details":"No published post matches 'nope'."}}
```

Each client IP may make 60 requests per 60 seconds across the whole API. `X-RateLimit-Remaining` counts down, and `X-RateLimit-Reset` is the Unix time the window resets. Over the limit, the API answers `429 RATE_LIMITED` with `Retry-After` in seconds: wait that long before the next request. Quote `X-Request-ID` when you report a problem.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `429 RATE_LIMITED` | Wait `Retry-After` seconds, and cache with ETags so repeated reads cost less. |
| `400 PARAM_CONFLICT` | Two parameters cannot be combined, such as `id` with `page`. Drop one. |
| A post you can see in the admin is missing | The API shows only published posts and approved comments. |
| `405 METHOD_NOT_ALLOWED` | The API is read-only: use `GET`, `HEAD` or `OPTIONS`. |

## See also

- [API v1 reference](../03-reference/04-api-v1/README.md): every endpoint, parameter and error code
- [Public API](../04-explanation/05-public-api.md): how the Worker handles a request

---

[← Previous: Enable Sign in with Idstead](07-enable-sign-in-with-idstead.md) · [Index](../README.md) · [Next: Instance configuration →](../03-reference/01-instance-configuration.md)
