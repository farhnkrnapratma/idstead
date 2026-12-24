# Add a custom color scheme

The admin can hold up to 12 custom color schemes next to the built-in ones, and you can make any scheme the default for visitors. Follow this guide to import a scheme from a file and use it on the site. No deploy is needed.

## Prerequisites

- Access to the admin portal.
- A base16 scheme as a CSS, SCSS, Tailwind, YAML or JSON file of at most 64 KB, or 16 colors you want to enter by hand. [Color schemes](../03-reference/03-color-schemes.md) lists the slots and formats.

## Steps

1. **Prepare the scheme.** A scheme is 16 colors named `base00` to `base0F`. This YAML file is a complete dark scheme:

    ```yaml
    system: "base16"
    name: "Midnight"
    variant: "dark"
    palette:
      base00: "#0d1117"
      base01: "#161b22"
      base02: "#30363d"
      base03: "#6e7681"
      base04: "#8b949e"
      base05: "#c9d1d9"
      base06: "#e6edf3"
      base07: "#f0f6fc"
      base08: "#ff7b72"
      base09: "#f2cc60"
      base0A: "#e3b341"
      base0B: "#7ee787"
      base0C: "#a5d6ff"
      base0D: "#79c0ff"
      base0E: "#d2a8ff"
      base0F: "#db6d28"
    ```

2. **Open the theme settings.** In the admin, go to **Settings → Site → Theme** and choose **Add theme**. A draft opens.
3. **Import the colors.** Upload the file or paste its text, then choose **Import colors**. The form says how many of the 16 slots it found. The file is read as text in your browser and never run; only the name, mode and 16 colors are saved.
4. **Check the draft.** Missing slots keep the draft's current color, so fill them with the color pickers. The name comes from the file's `name` key, and the mode from `variant`.
5. **Make it the default (optional).** Pick it in the **Dark theme** field, or in **Light theme** for a light scheme. **Default appearance** sets whether first-time visitors see light, dark or their system's mode.
6. **Save.** Choose **Save** at the bottom of the form. The admin shows "Theme settings saved." Visitors who never chose a scheme see it on their next page load. A visitor's own choice in the theme menu always wins.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Import finds fewer than 16 slots | Colors must be six-digit hex, with or without `#`. Three-digit hex, `rgb()`, `hsl()`, color names and `var()` are skipped. |
| The scheme lands in the wrong mode | Set `variant: light` or `variant: dark`. Without it, the mode comes from how bright `base00` is. |
| Text looks different from the palette | Text, button labels and links are adjusted to reach a 4.5:1 contrast, so a low-contrast palette stays readable. |
| You cannot add another scheme | The admin holds at most 12 custom schemes. Delete one first. |

## See also

- [Color schemes](../03-reference/03-color-schemes.md): slots, import formats and utilities for code
- [Theming](../04-explanation/13-theming.md): how schemes reach the page

---

[← Previous: Set environment variables and secrets](02-set-environment-variables-and-secrets.md) · [Index](../README.md) · [Next: Deploy with Workers Builds →](04-deploy-with-workers-builds.md)
