```mdrs
---
title: Shipping MDRS
excerpt: What changed when the Markdown engine became a drop-in superset.
tags: [mdrs, markdown]
---

# Shipping MDRS

The body starts here.
```

```mdrs
---
title: Live values
tags: [mdrs]
---
:::define
city: get('https://api.my-site.example/v1/author', '.profile.city')
:::

Written in ${city}.
```
