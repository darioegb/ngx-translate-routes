---
id: v3-to-v4
title: Migrating to v4
sidebar_position: 0
---

# Migrating from v3 to v4

v4 has one provider and a set of `withX()` features, drops the NgModule API, and requires Angular 21 and ngx-translate 18. Most apps need to change `app.config.ts`, and the routes that use `data.title`.

## Checklist

1. Update to Angular 21 or later and `@ngx-translate/core` 18 or later.
2. Configure ngx-translate with `provideTranslateService()`.
3. Replace `NgxTranslateRoutesModule` with `provideNgxTranslateRoutes()`.
4. Move the options that left the config to their `withX()` feature.
5. Replace `provideNgxTranslateRoutesSsr()` with `withSsr()`.
6. Replace `data: { title }` with `title` in your routes.
7. Replace the `onLanguageChange` callback with `languageChange$`.

## Requirements

| Package               | v3     | v4     |
| --------------------- | ------ | ------ |
| `@angular/*`          | `>=18` | `>=21` |
| `@ngx-translate/core` | `>=14` | `>=18` |

## Configure ngx-translate 18

ngx-translate 18 removed `TranslateModule.forRoot()`. Configure it with `provideTranslateService()` and the loader from `@ngx-translate/http-loader`:

```typescript
// Before (v3)
importProvidersFrom(
  TranslateModule.forRoot({
    defaultLanguage: 'en',
    useDefaultLang: true,
    loader: {
      provide: TranslateLoader,
      useFactory: httpLoaderFactory,
      deps: [HttpClient],
    },
  }),
)

// After (v4)
provideTranslateService({
  fallbackLang: 'en',
  loader: provideTranslateHttpLoader({
    prefix: '/assets/i18n/',
    suffix: '.json',
  }),
})
```

The rest of the ngx-translate changes are in its own release notes.

## The module is gone

`NgxTranslateRoutesModule` was deprecated in v3 and is removed.

```typescript
// Before
NgxTranslateRoutesModule.forRoot({ ... })

// After
provideNgxTranslateRoutes({ ... })
```

For an app that still uses NgModules, add the provider to `providers` of the `AppModule`, or to `bootstrapApplication`:

```typescript
@NgModule({
  providers: [provideNgxTranslateRoutes({ availableLanguages: ['en', 'es'] })],
})
export class AppModule {}
```

## The config is split into features

The config keeps three options: `availableLanguages`, `routePrefix` and `onError`. The others moved:

| v3 option                                         | v4                                                          |
| ------------------------------------------------- | ----------------------------------------------------------- |
| `enableLanguageInPath`                            | `withLanguageInPath()`                                      |
| `includeDefaultLanguageInPath`                    | `withLanguageInPath({ includeDefault: true })`              |
| `enableQueryParamsTranslate`                      | `withQueryParamsTranslation()`                              |
| `routeSuffixesWithQueryParams`                    | `withQueryParamsTranslation({ routeSuffix, paramsSuffix })` |
| `routeTranslationStrategy`, `routesUsingStrategy` | `withRouteTranslationStrategy(strategy, routes)`            |
| `cacheMethod: 'cookies'`                          | `withCookieCache()`                                         |
| `cookieExpirationDays`                            | `withCookieCache({ expirationDays })`                       |
| `cookieSameSite`                                  | `withCookieCache({ sameSite })`                             |
| `titlePrefix`                                     | `withTitleTranslation({ keyPrefix })`                       |
| `enableTitleTranslate: false`                     | `withoutTitleTranslation()`                                 |
| `enableSsrRouteTranslation`                       | `withSsr()` from `ngx-translate-routes/ssr`                 |
| `enableRouteTranslate`                            | Removed. Route translation is always on                     |
| `onLanguageChange`                                | Removed. Use `languageChange$`                              |

**Before (v3):**

```typescript
provideNgxTranslateRoutes({
  availableLanguages: ['en', 'es'],
  enableLanguageInPath: true,
  includeDefaultLanguageInPath: true,
  cacheMethod: 'cookies',
  cookieExpirationDays: 7,
  titlePrefix: 'pages',
})
```

**After (v4):**

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath({ includeDefault: true }),
  withCookieCache({ expirationDays: 7 }),
  withTitleTranslation({ keyPrefix: 'pages' }),
)
```

:::tip Removed options fail loudly
Passing a v3 option to the config throws an error that names its replacement, for example `enableLanguageInPath` (use `withLanguageInPath()`). You don't have to find them by hand.
:::

## SSR

`provideNgxTranslateRoutesSsr()` is removed. The `ngx-translate-routes/ssr` entry point now exports only the `withSsr()` feature:

```typescript
// Before (v3)
import { provideNgxTranslateRoutesSsr } from 'ngx-translate-routes/ssr'

provideNgxTranslateRoutesSsr({
  enableLanguageInPath: true,
  availableLanguages: ['en', 'es'],
})

// After (v4)
import {
  provideNgxTranslateRoutes,
  withLanguageInPath,
} from 'ngx-translate-routes'
import { withSsr } from 'ngx-translate-routes/ssr'

provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath(),
  withSsr(),
)
```

See the [SSR guide](../guides/ssr).

## Page titles use `TitleStrategy`

The title is now set by an Angular `TitleStrategy`, so it follows the router on the browser and on the server. Use Angular's `title` for the key:

```typescript
// Before (v3)
{ path: 'about', component: AboutComponent, data: { title: 'about' } }

// After (v4)
{ path: 'about', component: AboutComponent, title: 'about' }
```

- `data.title` still works as a fallback, but logs a warning in development and is removed in v5. If a route has both, `title` wins.
- A title that has no translation is shown as written.
- If your app has its own `TitleStrategy`, add `withoutTitleTranslation()` and keep yours.

See [Page Titles](../guides/titles).

## Language change callback

```typescript
// Before (v3)
provideNgxTranslateRoutes({
  onLanguageChange: () => console.log('changed'),
})

// After (v4)
inject(NgxTranslateRoutesService).languageChange$.subscribe(() => {
  console.log('changed')
})
```

## No longer exported

These are internal and are no longer part of the public API. If you relied on one, please open an issue:

- `DEFAULT_CONFIG`
- `NGX_TRANSLATE_ROUTES_CONFIG`
- `NgxTranslateRoutesStateService`
- the `RoutePath` and `PreloadedRoute` types
- `provideNgxTranslateRoutesSsr`

## Behaviour changes

These fix bugs, so you may notice them without changing any code:

- **Translated URLs opened directly** (a shared link, a new tab, a first visit) are resolved instead of ending on the not-found route, including the `/en/profile` URLs the library generates.
- **Only an available language is read as a language prefix.** A route such as `/me/profile` is no longer mistaken for one, and regions such as `pt-BR` work. Make sure `availableLanguages` lists every language the app supports.
- **The first language change after startup is handled.** In v3 it could be ignored.
- **Titles with route params** are cached per params. In v3, `/users/2` could show the title of `/users/1`.
- **Cookie values are URL-encoded**, and cookies written by earlier versions are still read.
- **Unreadable stored data** (a corrupted cookie or `localStorage` entry) is treated as empty instead of throwing.
