````mdrs
```mermaid
graph TD
  User((Browser)) -->|HTTPS| CF[Cloudflare Workers]
  CF -->|SSR| SK[SvelteKit]
  SK -->|Query| DB[(Cloudflare D1)]
```
````

````mdrs
```chart
type: line
title: Monthly active developers
subtitle: 2026
x: month
y: users
data:
  - { month: "Jan", users: 1200 }
  - { month: "Feb", users: 1950 }
  - { month: "Mar", users: 3100 }
```
````

````mdrs
```chart
type: line
title: Cold-start build time
subtitle: ms, lower is better
x: version
y: ["svelte", "react", "vue"]
series:
  - { key: "svelte", label: "SvelteKit", color: "#ff3e00" }
  - { key: "react", label: "Next.js", color: "#61dafb" }
  - { key: "vue", label: "Nuxt", color: "#42b883" }
data:
  - { version: "v1", svelte: 450, react: 1200, vue: 900 }
  - { version: "v2", svelte: 310, react: 820, vue: 650 }
```
````

````mdrs
```chart
type: donut
title: Traffic by channel
x: channel
y: visitors
data:
  - { channel: "Search", visitors: 4500 }
  - { channel: "GitHub", visitors: 3200 }
  - { channel: "Direct", visitors: 1800 }
```
````
