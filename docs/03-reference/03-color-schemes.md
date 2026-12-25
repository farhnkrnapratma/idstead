# Color schemes

This page lists the theme settings, the 16 base16 slots, the import formats the admin accepts and the color utilities to use in code. To import a scheme step by step, follow [Add a custom color scheme](../02-guides/03-add-a-custom-color-scheme.md). How the colors reach the page is explained in [Theming](../04-explanation/13-theming.md).

The settings live in the admin under **Settings → Site → Theme**. Changes apply on the next page load; no deploy is needed.

## Defaults

| Setting | Values | Effect |
| --- | --- | --- |
| **Default appearance** | System, Light, Dark | The mode a first-time visitor sees. System follows the visitor's operating system. |
| **Light theme** | any light scheme | The scheme used in light mode. |
| **Dark theme** | any dark scheme | The scheme used in dark mode. |

A visitor's own choice in the theme menu always wins and is kept in their browser. Visitors who never chose follow these defaults, including after you change them.

## Custom schemes

The admin holds up to 12 custom schemes. Upload and paste accept the formats below, up to 64 KB. The file is read as text in the browser and never run; only the name, mode and the 16 colors are saved.

A scheme is 16 [base16](https://github.com/tinted-theming/home) colors, `base00` to `base0F`:

| Slot | Role | Slot | Role |
| --- | --- | --- | --- |
| `base00` | Background | `base08` | Variables and errors |
| `base01` | Raised background | `base09` | Numbers and constants |
| `base02` | Selection and borders | `base0A` | Classes and warnings |
| `base03` | Comments | `base0B` | Strings and success |
| `base04` | Secondary text | `base0C` | Support and escapes |
| `base05` | Text | `base0D` | Functions and accent |
| `base06` | Bright text | `base0E` | Keywords |
| `base07` | Brightest text | `base0F` | Embedded tags |

### Rules

- **Names:** `base00`…`base0F`; the letter case of `0A`–`0F` does not matter.
- **Colors:** six-digit hex, with or without `#` (`#0d1117`, `0d1117`). Three-digit hex, `rgb()`, `hsl()`, `oklch()`, color names and `var()` are skipped.
- **Missing slots** keep the draft's current color, and the form says how many of the 16 it found. The last value wins when a slot appears twice.
- **Name:** taken from a `name` or `scheme` key when the draft has no name yet.
- **Mode:** taken from `variant: light|dark`; otherwise light when `base00` is bright, dark when it is not.
- Text, button labels and links are derived from the palette so they reach a 4.5:1 contrast, so a low-contrast palette stays readable.

### CSS

Custom properties in any selector:

```css
:root {
    --base00: #0d1117;
    --base01: #161b22;
    --base02: #30363d;
    /* … */
    --base0F: #db6d28;
}
```

### SCSS

Variables, one per line:

```scss
$base00: #0d1117;
$base01: #161b22;
// …
$base0F: #db6d28;
```

### Tailwind CSS 4

Theme variables in an `@theme` block, named `--color-<slot>`:

```css
@theme {
    --color-base00: #0d1117;
    --color-base01: #161b22;
    /* … */
    --color-base0F: #db6d28;
}
```

### Tailwind CSS 3 config

Colors in `tailwind.config.js` or `.ts`, quoted or not:

```js
export default {
    theme: {
        extend: {
            colors: {
                base00: '#0d1117',
                base01: '#161b22',
                // …
                base0F: '#db6d28'
            }
        }
    }
};
```

### base16 YAML

The tinted-theming format, or the older flat format with `scheme:` and bare hex values:

```yaml
system: "base16"
name: "Midnight"
variant: "dark"
palette:
  base00: "#0d1117"
  base01: "#161b22"
  # …
  base0F: "#db6d28"
```

### JSON

```json
{
    "name": "Midnight",
    "variant": "dark",
    "palette": { "base00": "#0d1117", "base01": "#161b22", "base0F": "#db6d28" }
}
```

## Using scheme colors in code

For changes to the site's own components. Markup uses the semantic Tailwind utilities from `packages/ui/src/styles/tokens.css`, which follow the active scheme in both modes. Never write a hex value, a Tailwind palette class or a `dark:` color override.

| Use | Utilities |
| --- | --- |
| Page and panels | `bg-canvas`, `bg-surface`, `bg-surface-subtle`, `bg-surface-muted`, `hover:bg-surface-hover`, `bg-overlay` |
| Text | `text-fg`, `text-fg-secondary`, `text-fg-muted`, `text-fg-accent`, `text-fg-success`, `text-fg-warning`, `text-fg-danger` |
| Borders | `border-line-subtle`, `border-line`, `border-line-strong` |
| Accent | `bg-accent`, `hover:bg-accent-hover`, `bg-accent-subtle`, `text-on-accent`, `ring-focus-ring` |
| Status | `bg-info-subtle text-info`, `bg-success-subtle text-success`, `bg-warning-subtle text-warning`, `bg-danger-subtle text-danger`, `bg-discovery-subtle text-discovery` |
| Opacity | `bg-fg/5`, `border-line/60` |

```svelte
<!-- Correct -->
<div class="rounded-md border border-line-subtle bg-surface p-4 text-fg">
    <p class="text-fg-muted">Muted text</p>
</div>

<!-- Wrong: fixed colors that ignore the scheme -->
<div class="border-gray-200 bg-white text-black dark:bg-gray-900">…</div>
```

In a component `<style>` block, start with `@reference` to the shared stylesheet and read the same tokens, or a base16 slot directly:

```css
@reference "../styles/global.css";

.callout {
    background: var(--color-surface-subtle);
    border-color: color-mix(in oklab, var(--base0D) 40%, var(--base00));
}
```

`var(--base00)`…`var(--base0F)` are always the active scheme's palette. Prefer the semantic tokens, which carry the contrast fixes.

## See also

- [Add a custom color scheme](../02-guides/03-add-a-custom-color-scheme.md)
- [Theming](../04-explanation/13-theming.md)

---

[← Previous: Environment variables](02-environment-variables.md) · [Index](../README.md) · [Next: API v1 →](04-api-v1/README.md)
