```mdrs
:::define
author: get('https://api.my-site.example/v1/author', '.profile.name')
city: get('https://api.my-site.example/v1/author', '.profile.city')
:::

Written by **${author}** in ${city}.
```

```mdrs
:::if get('https://api.my-site.example/v1/analytics', '.cookies')
This site sets analytics cookies only after you agree in the cookie banner.
:::elif get('https://api.my-site.example/v1/analytics', '.enabled')
This site measures visits with ${get('https://api.my-site.example/v1/analytics', '.name')}, which sets no cookies.
:::else
This site uses no analytics.
:::endif
```
