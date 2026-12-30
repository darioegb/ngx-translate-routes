---
id: v4-to-v5
title: Migrating to v5
sidebar_position: 0
---

# Migrating from v4 to v5

v5 translates URLs inside the router instead of rewriting them after each navigation. Links have their translated URL, nothing is stored in the browser, and SSR needs no setup. It requires Angular 22.

## Checklist

1. Update to Angular 22 or later.
2. Remove `withCookieCache()` and `withSsr()`.
3. Replace `data: { title }` with `title` in your routes.
4. Look for code that compares `router.url`, or the URL of a router event or guard, with text.

:::warning
Only the last step fails without an error. Search your app for `router.url`, `state.url`, `urlAfterRedirects` and `event.url`.
:::

## Requirements

| Package               | v4     | v5     |
| --------------------- | ------ | ------ |
| `@angular/*`          | `>=21` | `>=22` |
| `@ngx-translate/core` | `>=18` | `>=18` |

## `router.url` is the translated URL

In v4 `router.url` was the original route while the address bar showed the translated one. In v5 both are the same. Use `originalUrl` for the original:

```typescript
// Before (v4)
if (this.router.url === '/about') { ... }

// After (v5)
private readonly translateRoutes = inject(NgxTranslateRoutesService)

if (this.translateRoutes.originalUrl() === '/about') { ... }
```

The same goes for the URLs that the router gives to guards and events. Convert them with `getOriginalUrl()`:

```typescript
// Before (v4)
filter((event) => event.urlAfterRedirects.startsWith('/users'))

// After (v5)
filter((event) =>
  translateRoutes.getOriginalUrl(event.urlAfterRedirects).startsWith('/users'),
)
```

If you send page views to an analytics tool, they now have the translated URL, one per language. Send `originalUrl()` to keep them together.

These need no change:

- `routerLink`, `routerLinkActive`, `router.navigate()` and `router.navigateByUrl()` with the original routes.
- `router.isActive('/about', ...)`.
- Keeping `router.url` or `state.url` to go back to it later, even in another language.

## Removed features

| v4                                          | v5                                                    |
| ------------------------------------------- | ----------------------------------------------------- |
| `withCookieCache()`                         | Remove it. No URL is stored, in cookies or not        |
| `withSsr()` from `ngx-translate-routes/ssr` | Remove it. Routes are always translated on the server |
| `data: { title: 'about' }`                  | `title: 'about'`                                      |

```typescript
// Before (v4)
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath(),
  withCookieCache(),
  withSsr(),
)

// After (v5)
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath(),
)
```

v4 kept the visited URLs in the browser under `lastLocationPath`, in `localStorage` or in a cookie. v5 neither reads nor deletes it.

## An app with its own `UrlSerializer`

The library provides Angular's `UrlSerializer`. An app that provides its own cannot use both.

## Behaviour changes

- **Query params have their original name in your code**, also when a translated URL is opened directly. In v4 the component got the translated name.
- **A page that does not exist** (the `**` route) keeps its path as written. In v4 its segments were translated.
- **The value of a param** is never translated in lazy routes either, except in those of an NgModule that is not loaded yet.
