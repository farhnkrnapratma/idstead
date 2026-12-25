# MDRS

Posts and legal pages are written in MDRS (Markdown Rich Syntax), a Markdown superset with directives, math, diagrams, charts, references, variables and live data. This page points to the syntax reference.

## Syntax reference

The syntax guide lives in the [mdrs repository](https://github.com/farhnkrnapratma/mdrs/tree/main/docs/04-syntax), and the Rust renderer there is the reference engine. Idstead renders MDRS with the TypeScript engine in [`packages/mdrs/core`](../../packages/mdrs/core/README.md).

## Example

A short post that uses a callout and a variable:

```mdrs
:::define
name: "Idstead"
:::

# Hello

:::note
This site runs on ${name}.
:::
```

The engine renders it to this HTML:

Output:

```html
<h1>Hello</h1>
<div class="mdrs-alert mdrs-alert--note">
  <div class="mdrs-alert-title">
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mdrs-icon mdrs-icon-info"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
    <span>Note</span>
  </div>
  <div class="mdrs-alert-content"><p>This site runs on Idstead.</p>
</div>
</div>
```

## See also

- [Publishing and the newsletter](../04-explanation/07-publish-and-newsletter.md): how a saved post is rendered and stored

---

[← Previous: Workers and bindings](08-workers-and-bindings.md) · [Index](../README.md) · [Next: Explanation →](../04-explanation/README.md)
