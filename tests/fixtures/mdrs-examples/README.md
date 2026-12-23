```mdrs
:::define
project: "MDRS"
stable: false
:::

# Hello from ${project}

Plain **Markdown** works as usual, with [links](https://commonmark.org) and `code`.

:::tip
Directives open with `:::name` and close with a bare `:::`.
:::

${if !stable}This build is a preview.${endif}

Inline math: $$ e^{i\pi} + 1 = 0 $$
```

````mdrs
---
title: Optional YAML frontmatter, first line only
tags: [mdrs]
---

:::note
Also :::tip, :::important, :::warning and :::caution.
:::

:::callout title="Changelog" icon="rocket"
Custom callout. `title` is required, `icon` is optional.
:::

:::details summary="Click to expand"
Collapsible content.
:::

:::tabs
::tab label="One" icon="zap"
Any Markdown.
::
::tab label="Two"
More Markdown.
::
:::

:::snippets key="pm"
::tab label="bun" icon="terminal"
```sh
bun add katex
```
::
:::

:::steps
1. First
2. Second
:::

:::embed url="https://youtu.be/VIDEO_ID"

- [*] In progress, also [/] [-] [!] [?]

Inline $$ a^2 + b^2 = c^2 $$ and a block:

:::math
\int_{-\infty}^{\infty} e^{-x^2} \, dx = \sqrt{\pi}
:::

A claim[^source].

:::references
[^source]: Source description.

:::

```python filename="main.py" mark=1,3..4
print("one")
print("two")
print("three")
print("four")
```
````
