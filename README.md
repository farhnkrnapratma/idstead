<h1 align="center">Idstead</h1>
<p align="center">A self-hostable personal site and identity home: profile, blog, projects, resume, funding and contact pages, an admin portal and a public API, running on Cloudflare Workers.</p>
<p align="center"><a href="https://fkp.my.id/">Live example</a></p>

[![CircleCI](https://dl.circleci.com/status-badge/img/circleci/stZqvYiNAK17m5zy7ERCb/BDLW7JXAHEyjA2xUDLSUa5/tree/main.svg?style=svg)](https://dl.circleci.com/status-badge/redirect/circleci/stZqvYiNAK17m5zy7ERCb/BDLW7JXAHEyjA2xUDLSUa5/tree/main) [![codecov](https://codecov.io/gh/farhnkrnapratma/idstead/graph/badge.svg)](https://codecov.io/gh/farhnkrnapratma/idstead) ![License](https://img.shields.io/badge/license-AGPL--3.0--only-blue)

---

Idstead gives one person a complete web presence on their own domain, with no server to run: a site, a blog, an admin portal and a public API, all on Cloudflare Workers. Every piece of content lives in the database, so you set it up once and edit everything in the admin.

> **Note:** Idstead is being extracted from a personal site. Expect breaking changes before the first release.

## Example

Every instance serves its posts, profile and resume through a read-only API:

```sh
curl "https://api.example.com/v1/blog?limit=1"
```

Output, formatted:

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

## Quick start

You need [Bun](https://bun.com/) and a Cloudflare account with a domain.

```sh
git clone https://github.com/farhnkrnapratma/idstead.git
cd idstead
bun install
cp .env.example .env   # fill in your keys
bun run setup          # dry run: checks everything, changes nothing
bun run setup apply    # creates and deploys the instance
```

[Getting started](docs/01-getting-started/README.md) walks through every step, including the keys `.env` needs.

## Features

- **Your own site:** profile, blog, projects, resume, funding, contact and legal pages on your domain.
- **Rich posts:** write in [MDRS](docs/03-reference/09-mdrs.md), a Markdown superset with callouts, tabs, math, diagrams and live data, with search, comments and a newsletter built in.
- **Readable by machines:** every page as Markdown through `Accept: text/markdown`, `.md` and `.txt` files of posts and legal pages, an Atom feed, a sitemap, `llms.txt` and `.well-known` documents.
- **A public API** at `/v1`, read-only, with an OpenAPI description.
- **A private admin portal** behind Cloudflare Access, for posts, moderation, profile, resume, analytics and theme.
- **An identity home:** WebFinger, avatars by email hash, and [Sign in with Idstead](docs/02-guides/07-enable-sign-in-with-idstead.md) through OpenID Connect.
- **Visitor comfort:** light, dark or system mode, base16 color schemes, font scale, reduced motion, higher contrast and a dyslexia-friendly font.

## Documentation

The [documentation](docs/README.md) is split by what you need:

- [Getting started](docs/01-getting-started/README.md): set up a new instance.
- [Guides](docs/README.md#02-guides): deploy, configure, fix the newsletter, use the API.
- [Reference](docs/README.md#03-reference): every setting, variable, endpoint and table.
- [Explanation](docs/04-explanation/README.md): how each part works and why.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, checks, branches and commits. Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md), not in a public issue.

## Accessibility

Idstead aims for WCAG 2.2 AA. [ACCESSIBILITY.md](ACCESSIBILITY.md) lists the goals, the known limitations and how to report a barrier.

## License

Idstead is licensed under the [GNU Affero General Public License v3.0 only](LICENSE). The MDRS packages in `packages/mdrs/` are licensed under MIT OR Apache-2.0. Site content belongs to each site's owner, and the Idstead name and marks are not covered by any code license. See [LICENSING.md](LICENSING.md) and [TRADEMARKS.md](TRADEMARKS.md).
