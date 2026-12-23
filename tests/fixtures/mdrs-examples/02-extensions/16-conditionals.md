```mdrs
:::if get('https://api.my-site.example/v1/analytics', '.enabled')
This site measures visits with ${get('https://api.my-site.example/v1/analytics', '.name')}.
:::elif get('https://api.my-site.example/v1/analytics', '.provider') == "none"
This site uses no analytics.
:::else
Analytics are being set up.
:::endif
```

```mdrs
:::define
cookies: true
:::

:::if cookies
:::if get('https://api.my-site.example/v1/analytics', '.provider') == 'ga4'
Google Analytics sets cookies only after you agree.
:::else
Cookies are set only after you agree.
:::endif
:::endif
```

```mdrs
:::define
stable: false
version: "2.1"
:::

This is ${if stable}the **stable** release${else}preview build ${version}${endif}.
```

```mdrs
:::define
on: get('https://api.my-site.example/v1/analytics', '.enabled')
name: get('https://api.my-site.example/v1/analytics', '.name')
provider: get('https://api.my-site.example/v1/analytics', '.provider')
:::

Analytics: ${if on}**on** (${name})${else}off${endif}.

This site ${if get('https://api.my-site.example/v1/analytics', '.cookies')}sets cookies only after you agree${else}sets no cookies${endif}.

Provider: ${if provider == "ga4"}Google Analytics${elif provider == "umami"}Umami${else}none${endif}.
```
