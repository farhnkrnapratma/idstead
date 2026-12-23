# @mdrs/core

The MDRS (Markdown Rich Syntax) engine. It turns MDRS source into sanitized HTML and has no dependency on Svelte, SvelteKit or any other workspace package.

```ts
import { prepareMarkdownPage, renderMarkdown, validateDefineForSave } from '@mdrs/core';

const html = await renderMarkdown(source);
const { html: page, headings } = await prepareMarkdownPage(source, fetcher);
const { ok, errors } = await validateDefineForSave(source, fetcher);
```

`fetcher` (a `JsonFetcher`, `(url) => Promise<unknown>`) returns the parsed JSON behind `get(url, path)` in expressions and conditions. The engine checks each URL with `checkGetUrl` (https, no credentials), fetches each URL once per render, allows at most 10 different URLs per document, and selects one string, number or boolean with the jq-style path. Without a fetcher, `unavailableFetcher()` is used and `get()` renders an error marker. The site passes `fetchJson` (`packages/lib/src/server/mdrsFetch.ts`) on the server, and the admin preview proxies through `/api/internal/admin/mdrs-get`.

## Entry points

Only this is public. Everything else under `src/` is internal and may change.

| Entry | File | Contents |
| --- | --- | --- |
| `@mdrs/core` | `src/index.ts` | Rendering, headings, frontmatter, sanitizer, `:::define` validation and resolver building blocks, plain-text conversion |

## Layout

| Path | Responsibility |
| --- | --- |
| `src/markdown.ts` | The pipeline: runs every step in order |
| `src/render/` | One module per syntax: `containers` (directives, tabs, embeds), `parser` (marked renderers), `math`, `details`, `steps`, `footnotes`, `tasks`, `headings`, `attrs`, `verbatim` |
| `src/define/` | The `:::define` language: `lexer`, `parser`, `ast`, `values`, `evaluate`, `block`, `interpolation`, `conditionals`, `identifiers`, `validate`, `errors` |
| `src/frontmatter.ts`, `src/references.ts`, `src/icons.ts`, `src/placeholders.ts` | Frontmatter, `:::references`, `icon=` loading, internal placeholders |
| `src/sanitize.ts` | The allowlist sanitizer that every render ends with |
| `src/plainText.ts`, `src/entities.ts` | Plain-text output and entity decoding |
| `src/limits.ts` | Document size limit |

The package ships TypeScript source with extensionless relative imports, so a consumer has to bundle it: the Svelte apps list it in `ssr.noExternal` (`apps/web/vite.config.ts`, `apps/admin/vite.config.ts`), and wrangler bundles it for the API and jobs Workers.

The language is documented in the MDRS syntax guide in the mdrs repository, linked from [docs/08-mdrs](../../../docs/08-mdrs/README.md); the Rust renderer there is the reference engine. `bun run check` type-checks the package on its own (strict `tsc`); `tests/mdrsDocsSnapshot.test.ts` pins the output of every example in `tests/fixtures/mdrs-examples/`.
