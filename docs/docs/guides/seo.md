---
id: seo
title: SEO Links
sidebar_position: 3
---

# SEO Links

:::info
`withSeoLinks()` is available since **v4.2.0**.
:::

`withSeoLinks()` keeps the `canonical` and `hreflang` links of the current page in the `<head>`, so search engines know its version in every language.

## Enable

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath({ includeDefault: true }),
  withSeoLinks({ origin: 'https://example.com' }),
  withSsr(),
)
```

On `/es/sobreNosotros`, the page has:

```html
<link rel="canonical" href="https://example.com/es/sobreNosotros" />
<link
  rel="alternate"
  hreflang="es"
  href="https://example.com/es/sobreNosotros"
/>
<link rel="alternate" hreflang="en" href="https://example.com/en/aboutUs" />
<link
  rel="alternate"
  hreflang="x-default"
  href="https://example.com/en/aboutUs"
/>
```

They follow every navigation and language change. `x-default` is the URL in the fallback language of ngx-translate.

## Options

| Option        | Default                   | Description                                                              |
| ------------- | ------------------------- | ------------------------------------------------------------------------ |
| `origin`      | The origin of the request | Origin of the links. Set it when prerendering or behind a proxy          |
| `queryParams` | `[]`                      | Query params that make a different page. The others are not in the links |

For a paginated list, keep the page number and leave out the rest, such as `utm_source`:

```typescript
withSeoLinks({ origin: 'https://example.com', queryParams: ['page'] })
```

## What to know

- **Use a URL per language.** Combine it with `withLanguageInPath()`. Without it, a route with the same translation in two languages gives both the same URL.
- **Every language is loaded.** The links need the route translations of all of `availableLanguages`, so their files are requested on the first page.
- **Use SSR.** With [`withSsr()`](ssr) the links are in the HTML the server sends. Without it, only crawlers that run JavaScript see them.
- **It owns these links.** A `canonical` or `hreflang` link you wrote in `index.html` is replaced.
- A route with `skipTranslation` only gets the `canonical`, and the `**` route gets no links.
