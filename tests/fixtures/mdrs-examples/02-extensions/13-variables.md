```mdrs
:::define
site_name: "my-site.example"
version: "2.1"
year: 2026
is_production: true
greeting: "Welcome to " + this.site_name
locales: ["en", "id"]
stats: { directives: 14, stable: true }
:::

**${greeting}.** Engine v${version}, © ${year}.

- First locale: ${locales[0]} of ${locales.length}
- Directives: ${stats.directives}
- ${if is_production}You are viewing the production build.${endif}
```

```mdrs
:::define
price: 120000, discount: 0.15 // separated by a comma
final_price: this.price * (1 - this.discount)
:::

Final price: Rp ${final_price}
```

```mdrs
:::define
name: "MDRS"
literal: 'Hello $name'
greeting: "Hello $name, version ${1 + 1}"
price: "Costs $5, not \$name"
:::

${literal} · ${greeting} · ${price}
```

```mdrs
:::define
n: 3
:::

${n} × 2 + 1 = ${n * 2 + 1}, and n ≥ 3 is ${n >= 3}.
```
