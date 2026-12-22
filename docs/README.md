# Documentation

Documentation for Idstead, a self-hostable personal site and identity home. The project overview is the root [README.md](../README.md). Every page here is numbered, so the folders and files sort in reading order. Examples use `example.com` for the site, `admin.example.com` for the admin portal and `api.example.com` for the API, and the default resource names from `idstead.example.jsonc` (`idstead-web`, `idstead-newsletter`, and so on).

## 01 Getting started

| Page | Covers |
| --- | --- |
| [01-getting-started/](01-getting-started/README.md) | What you need, the environment variables, and what is left after setup |
| [01-setup-script.md](01-getting-started/01-setup-script.md) | `bun run setup`: the dry run, `apply`, the answers file and each step |
| [02-ai-agent.md](01-getting-started/02-ai-agent.md) | Letting an AI coding agent run the setup through the `setup-idstead` skill |
| [03-manual-setup.md](01-getting-started/03-manual-setup.md) | The same steps by hand |

## 02 Configuration

| Page | Covers |
| --- | --- |
| [01-instance.md](02-configuration/01-instance.md) | `idstead.jsonc`: domains, Cloudflare resource names, cron, and `bun run configure` |
| [02-environment.md](02-configuration/02-environment.md) | Every environment variable and binding, per app |
| [03-color-schemes.md](02-configuration/03-color-schemes.md) | Default appearance and schemes, custom scheme file formats (CSS, SCSS, Tailwind, YAML, JSON), and the color utilities to use in code |

## 03 Architecture

[03-architecture/](03-architecture/README.md) holds fourteen low-level diagrams, from the browser through Cloudflare to D1 and R2. Each one names the source files it was verified against.

## 04 Public API

| Page | Covers |
| --- | --- |
| [04-api/](04-api/README.md) | Versions and versioning policy |
| [01-v1/](04-api/01-v1/README.md) | `api.example.com/v1`: [parameters](04-api/01-v1/01-parameters.md), [errors](04-api/01-v1/02-errors.md), [blog](04-api/01-v1/03-blog.md), [author & resume](04-api/01-v1/04-author.md), [search](04-api/01-v1/05-search.md), [discovery](04-api/01-v1/06-discovery.md) |
| [02-ard.md](04-api/02-ard.md) | `example.com/api/ard` (Agent Registry Discovery, unversioned) |

## 05 Development

| Page | Covers |
| --- | --- |
| [01-local-setup.md](05-development/01-local-setup.md) | Install, environment variables, dev servers, everyday commands |
| [02-testing.md](05-development/02-testing.md) | Test suite map, the live API suite, coverage gaps |
| [03-scripts-and-tooling.md](05-development/03-scripts-and-tooling.md) | `tooling/` hooks, plugins and the setup script |

## 06 Operations

| Page | Covers |
| --- | --- |
| [01-deployment.md](06-operations/01-deployment.md) | Workers Builds, environments, bindings, migrations |
| [02-newsletter.md](06-operations/02-newsletter.md) | Subscription lifecycle, queue delivery, recovery procedures |

## 07 Security

[07-security.md](07-security.md) covers the trust boundaries, admin MFA, request integrity, data access and headers. To report a vulnerability, see [SECURITY.md](../SECURITY.md).

## 08 MDRS (Markdown syntax)

[08-mdrs/](08-mdrs/README.md) documents MDRS, the Markdown Rich Syntax every post and legal page is written in. [SHOWCASE.md](08-mdrs/SHOWCASE.md) is a draft post that uses every feature. MDRS will move to its own repository; until then its documentation lives here.

| Part | Covers |
| --- | --- |
| [01-markdown/](08-mdrs/README.md#part-1-standard-markdown) | Standard Markdown: headings, emphasis, links, lists, tables, code, footnotes, raw HTML |
| [02-extensions/](08-mdrs/README.md#part-2-mdrs-extensions) | Frontmatter, directives, callouts, details, tabs, steps, code block options, task states, media, math, diagrams, charts, references, variables, live data, conditionals, escaping |
| [03-reference/](08-mdrs/README.md#part-3-reference) | [Compatibility](08-mdrs/03-reference/01-compatibility.md), [rendering pipeline](08-mdrs/03-reference/02-rendering-pipeline.md), [styling](08-mdrs/03-reference/03-styling.md), [roadmap](08-mdrs/03-reference/04-roadmap.md) |

## Related

- [CONTRIBUTING.md](../CONTRIBUTING.md): branching, commits and checks.
- `CLAUDE.md`: conventions for Claude Code, the coding agent this repository is set up for.

## Keeping docs accurate

- Describe what the code does now, and name the source files so the next editor can re-verify.
- Write for any instance: use `example.com` and the default resource names, never one particular site's domain or Worker names.
- Name every file and folder under `docs/` with a three-digit position and a kebab-case name (`01-overview.md`, `02-configuration/`). Each folder counts from `001` with no gaps. Only `README.md` (the folder index) and `SHOWCASE.md` are exempt. To insert a page, renumber the ones after it and update their links. `tests/docsLayout.test.ts` checks the names, the numbering and every relative link and anchor.
- Check the Mermaid diagrams with `bunx @mermaid-js/mermaid-cli@11 -i <file> -o /tmp/out.md` before committing.
- When an API route changes, update `packages/lib/src/openapi.ts`, `apps/api/src/README.md` and `docs/04-api/01-v1/` together.
