# Theming

Every color on the site comes from a base16 color scheme. Visitors choose light, dark or system appearance and a scheme for each mode; the site owner sets the default appearance and the default light and dark schemes, and adds custom schemes in the admin ([Color Schemes](../03-reference/03-color-schemes.md)). Page colors, code blocks, Mermaid diagrams and the Markdown editor read the same scheme, so they always match.

```mermaid
sequenceDiagram
    participant A as Admin browser
    participant W as Admin Worker
    participant D as D1
    participant P as Web Worker
    participant B as Visitor browser
    A->>W: POST /api/internal/admin/site-settings/theme
    W->>D: db_site_settings key 'theme'
    P->>D: site.theme()
    P-->>B: meta idstead-appearance and idstead-schemes, custom scheme style
    B-->>B: theme-init.js sets the dark class and data-scheme
    B-->>B: themeStore applies the visitor's picks
```

## Schemes

- **Palette:** a scheme is 16 colors, `base00` (background) to `base0F`, in the [base16](https://github.com/tinted-theming/home) format that highlight.js themes use.
- **Built-in catalog:** `tooling/colorSchemes.ts` lists the curated schemes. It reads base16 palettes from `highlight.js/styles/base16/*.css`. GitHub, GitHub Dark, GitHub Dark Dimmed and Tokyo Night set their palette by hand and derive `--hl-*` overrides from their original highlight.js stylesheet, so code looks exactly like that theme. Ayu uses the tinted-theming base16 palettes. `bun run schemes` writes `packages/domain/src/colorSchemeCatalog.ts`, `packages/ui/src/styles/schemes.css` and `packages/mdrs/dom/src/hljs.css`; `tests/colorSchemes.test.ts` fails when they are out of date.
- **Defaults:** GitHub for light and GitHub Dark for dark (`DEFAULT_SCHEMES` in `packages/domain/src/colorSchemes.ts`).

## Colors

- `schemes.css` declares `--base00`…`--base0F` and the derived `--scheme-*` roles for each `[data-scheme='<id>']`, with the GitHub schemes as the defaults on `:root`.
- `tokens.css` maps every semantic token (`--color-canvas`, `--color-fg-muted`, `--color-accent`, …) to those variables.
- `schemeRoles()` derives text colors that reach a 4.5:1 contrast on the background and on raised surfaces, and button label colors that reach 4.5:1 on their fill. It mixes a palette color toward the text color until it passes, so a custom scheme stays readable too. `tests/colorSchemes.test.ts` checks every built-in scheme.
- `hljs.css` is the one highlight.js stylesheet: each token reads `var(--hl-<token>, var(--base0X))`. Code blocks and the editor set `data-scheme` for their own mode, so a code block forced to light or dark uses the matching scheme.
- Code comments keep the color the highlight.js theme gives them, which is below 4.5:1 in most schemes.

## Visitor choice

- `themeStore` (`packages/ui/src/stores/themeStore.svelte.ts`) stores the visitor's appearance in `theme` once they pick one (until then it follows the site's default appearance, also when that changes) and the scheme picks in `idstead_scheme_light` and `idstead_scheme_dark`, then sets the `dark` class and `data-scheme` on `<html>`.
- `theme-init.js` runs after the head is rendered and applies the same choice before the first paint, falling back to the defaults in `<meta name="idstead-appearance">` and `<meta name="idstead-schemes">`.
- The theme menu (`ThemeSelect.svelte`) switches appearance, lists the light and dark schemes with a swatch, and resets the picks.

## Site setting

- **Storage:** the `theme` key in `db_site_settings`, `{ "appearance": "auto|light|dark", "light": "<id>", "dark": "<id>", "custom": [ … ] }` (a missing `appearance` reads as `auto`), with up to 12 custom schemes. A missing or invalid value reads as the defaults. Reads are cached under the `site` generation.
- **Admin:** Settings → Site → **Theme** (`SiteThemeSettings.svelte`) through `GET`/`POST /api/internal/admin/site-settings/theme`, behind `blogAdmin`. A custom scheme is named, given a mode, and gets its 16 colors from color pickers, a copy of another scheme, or an uploaded or pasted CSS, SCSS, Tailwind, base16 YAML or JSON source (`parseSchemeSource()`, up to 64 KB). A rejected value answers `400 SITE_SETTINGS_INVALID`. Saving logs `settings.theme` (category `settings`).
- **Rendering:** `ThemeHead.svelte` in both apps' root layouts renders the appearance and scheme defaults meta tags, the `theme-color` meta tag and a `<style>` with the custom schemes, which `customSchemeCss()` builds only from validated `#rrggbb` colors.

Source: `packages/domain/src/colorSchemes.ts`, `packages/domain/src/colorSchemeCatalog.ts`, `tooling/colorSchemes.ts`, `packages/ui/src/styles/tokens.css`, `packages/ui/src/styles/schemes.css`, `packages/mdrs/dom/src/hljs.css`, `packages/ui/src/stores/themeStore.svelte.ts`, `packages/ui/src/themeColors.ts`, `packages/ui/src/components/ThemeHead.svelte`, `packages/ui/src/components/filter/ThemeSelect.svelte`, `packages/mdrs/dom/src/codeBlocks.ts`, `packages/mdrs/dom/src/mermaid.ts`, `packages/data/d1/migrations/0010_site_theme.sql`, `packages/data/src/d1/siteSettings.ts`, `packages/lib/src/server/siteTheme.ts`, `apps/admin/src/lib/components/admin/SiteThemeSettings.svelte`, `apps/admin/src/routes/api/internal/admin/site-settings/theme/+server.ts`, `apps/web/static/theme-init.js`.

---

[← Previous: Content licensing](12-content-licensing.md) · [Index](../README.md) · [Next: Security model →](14-security-model.md)
