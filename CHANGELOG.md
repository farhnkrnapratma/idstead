# Changelog

All notable changes to Idstead are documented in this file. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0-alpha.20270103.1] - 2027-01-03

The first release of Idstead: a self-hostable personal site and identity home on Cloudflare Workers, D1 and R2.

### Added

- Public site with a profile homepage, blog, projects, resume, funding, contact and legal pages.
- Blog posts written in MDRS, a Markdown superset with callouts, tabs, math, diagrams and live data, plus search, comments, feedback and a newsletter.
- Machine-readable output: `.md` and `.txt` versions of pages, an Atom feed, a sitemap, `llms.txt` and `.well-known` documents.
- Read-only public REST API at `/v1` with an OpenAPI description.
- Admin portal behind Cloudflare Access for posts, moderation, profile, resume, legal pages, analytics and theme settings.
- Identity features: WebFinger, avatars by email hash and an OpenID Connect provider.
- Visitor controls for light, dark or system mode, base16 color schemes, font scale, reduced motion, higher contrast and a dyslexia-friendly font.
- Setup script that configures an instance, creates its Cloudflare resources and deploys it.

[Unreleased]: https://github.com/farhnkrnapratma/idstead/compare/v0.1.0-alpha.20270103.1...develop
[0.1.0-alpha.20270103.1]: https://github.com/farhnkrnapratma/idstead/releases/tag/v0.1.0-alpha.20270103.1
