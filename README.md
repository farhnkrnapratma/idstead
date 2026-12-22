<h1 align="center">Idstead</h1>
<p align="center">A self-hostable personal site and identity home: profile, blog, projects, resume, funding and contact pages, an admin portal and a public API, running on Cloudflare Workers.</p>
<p align="center"><a href="https://fkp.my.id/">Live example</a></p>

[![CircleCI](https://dl.circleci.com/status-badge/img/circleci/stZqvYiNAK17m5zy7ERCb/BDLW7JXAHEyjA2xUDLSUa5/tree/main.svg?style=svg)](https://dl.circleci.com/status-badge/redirect/circleci/stZqvYiNAK17m5zy7ERCb/BDLW7JXAHEyjA2xUDLSUa5/tree/main) [![codecov](https://codecov.io/gh/farhnkrnapratma/idstead/graph/badge.svg)](https://codecov.io/gh/farhnkrnapratma/idstead) [![Conventional Commits](https://img.shields.io/badge/Conventional_Commits-1.0.0-fe5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org) [![Built with Nix](https://img.shields.io/badge/built_with-Nix-5277C3?logo=nixos&logoColor=white)](https://nixos.org) [![Checked with Biome](https://img.shields.io/badge/Checked_with-Biome-60a5fa?style=flat&logo=biome)](https://biomejs.dev) ![License](https://img.shields.io/badge/license-AGPL--3.0--only-blue)

---

> **Warning:** Idstead is being extracted from a personal site and is not ready for other deployments yet. Data lives in Cloudflare D1 and R2, and Cloudflare Access guards the admin. Expect breaking changes until the first release.

## Features

- **Public site:** profile homepage, `/blog`, `/projects`, `/resume`, `/funding`, `/contact` and legal pages.
- **Blog in [MDRS](docs/08-mdrs/README.md):** a Markdown superset with callouts, tabs, math, diagrams and live data; search, comments, feedback and a newsletter.
- **Machine-readable output:** `.md` and `.txt` twins, Atom feed, sitemap, `llms.txt` and `.well-known` documents.
- **Public REST API** (`/v1`, read-only) with an OpenAPI description.
- **Admin portal** behind Cloudflare Access: post editor, moderation, profile, resume, legal pages, analytics and theme settings.
- **Identity home:** WebFinger, avatars by email hash and an OpenID Connect provider ([identity provider](docs/03-architecture/12-identity-provider.md)).
- **Visitor controls:** light, dark or system mode with base16 color schemes, font scale, reduced motion, higher contrast and a dyslexia-friendly font.

All personal content lives in the database, so one codebase serves any number of sites.

## Quick start

Requires [Bun](https://bun.com/) and a Cloudflare account with a domain.

```sh
git clone https://github.com/farhnkrnapratma/idstead.git
cd idstead
bun install
bun run setup          # dry run; `bun run setup apply` creates the instance
```

See [getting started](docs/01-getting-started/README.md) for the setup script, manual setup and local development.

## Documentation

Everything else is in [`docs/`](docs/README.md): configuration, architecture, the [public API](docs/04-api/README.md), development, operations and security.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for branches, commits and checks. To report a vulnerability, follow [`SECURITY.md`](SECURITY.md) rather than opening a public issue.

## License

Idstead is licensed under the [GNU Affero General Public License v3.0 only](LICENSE). The MDRS packages in `packages/mdrs/` are licensed under MIT OR Apache-2.0. Site content belongs to each site's owner, and the Idstead name and marks are not covered by any code license. See [LICENSING.md](LICENSING.md) and [TRADEMARKS.md](TRADEMARKS.md).
