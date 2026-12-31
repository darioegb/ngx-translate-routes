---
id: configuration
title: Configuration Reference
sidebar_position: 4
---

# Configuration Reference

```typescript
provideNgxTranslateRoutes(config?, ...features)
```

The config holds the options every app needs. Everything optional is a **feature**, a `withX()` function passed after the config. Features you don't use are not in your bundle.

What was added in a later version says since which one it is available.

## Config

| Option               | Type                       | Default     | Description                                                                                                                  |
| -------------------- | -------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `availableLanguages` | `string[]`                 | `['en']`    | Every language the app supports. Used to recognise a language in a URL (language in path, shared links, SSR). Always set it. |
| `routePrefix`        | `string`                   | `'routes'`  | Top-level key in the translation file for route paths                                                                        |
| `onError`            | `(error: unknown) => void` | `undefined` | Called when a translation fails, instead of logging to `console.error`                                                       |

Passing an option that moved to a feature throws an error that names its replacement. See the [migration guide](migration/v4-to-v5).

## Features

| Feature                                                     | What it does                                                                                    |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `withLanguageInPath({ includeDefault })`                    | Puts the language in the URL: `/es/sobreNosotros`. See [guide](guides/language-in-path)         |
| `withQueryParamsTranslation({ routeSuffix, paramsSuffix })` | Translates query parameter names. See [guide](guides/query-params)                              |
| `withRouteTranslationStrategy(strategy, routes)`            | Resolves the key of some routes with your own function. See [guide](guides/custom-strategy)     |
| `withSeoLinks({ origin, queryParams })`                     | Adds the `canonical` and `hreflang` links of the page. Since 4.2.0. See [guide](guides/seo)     |
| `withTitleTranslation({ keyPrefix })`                       | Changes where titles are looked up. Title translation is already on. See [guide](guides/titles) |
| `withoutTitleTranslation()`                                 | Leaves the page title to Angular                                                                |

| Feature option                           | Default                                                |
| ---------------------------------------- | ------------------------------------------------------ |
| `withLanguageInPath({ includeDefault })` | `includeDefault: false`                                |
| `withQueryParamsTranslation()`           | `routeSuffix: 'root'`, `paramsSuffix: 'params'`        |
| `withSeoLinks()`                         | `origin`: the origin of the request, `queryParams: []` |
| `withTitleTranslation()`                 | `keyPrefix: 'titles'`                                  |

`withCookieCache()` and `withSsr()` are deprecated: they do nothing since v5 and will be deleted in v6.

## Examples

### Minimal

```typescript
provideNgxTranslateRoutes({ availableLanguages: ['en', 'es'] })
```

### Everything

```typescript
import {
  provideNgxTranslateRoutes,
  withLanguageInPath,
  withQueryParamsTranslation,
  withSeoLinks,
} from 'ngx-translate-routes'

provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath({ includeDefault: true }),
  withQueryParamsTranslation(),
  withSeoLinks({ origin: 'https://example.com' }),
)
```

### Custom translation key prefixes

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'], routePrefix: 'navigation.paths' },
  withTitleTranslation({ keyPrefix: 'navigation.titles' }),
)
```

### Leave titles to Angular

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withoutTitleTranslation(),
)
```

### Error handling

By default, a failure while translating logs to `console.error`. Provide `onError` to handle it yourself, for example to report it to your error tracker:

```typescript
provideNgxTranslateRoutes({
  availableLanguages: ['en', 'es'],
  onError: (error) => errorTrackingService.report(error),
})
```

## Reacting to a language change

Inject `NgxTranslateRoutesService` and subscribe to `languageChange$`. It emits once the route and the title have been translated for the new language.

```typescript
import { inject } from '@angular/core'
import { NgxTranslateRoutesService } from 'ngx-translate-routes'

const translateRoutes = inject(NgxTranslateRoutesService)
translateRoutes.languageChange$.subscribe(() => {
  console.log('Language changed and routes re-translated')
})
```

:::note
`languageChange$` replaces the `onLanguageChange` callback of v3.
:::

## The original URL

:::info
`originalUrl` and `getOriginalUrl()` are available since **v4.3.0**.
:::

`router.url` is the translated URL, the one in the address bar. `NgxTranslateRoutesService` gives the one your routes are written with, which is the same in every language:

```typescript
const translateRoutes = inject(NgxTranslateRoutesService)

router.url // '/es/sobreNosotros?tab=1'
translateRoutes.originalUrl() // '/about?tab=1'
```

`originalUrl` is a signal, and is `/` until the first navigation ends. For any other URL, such as the `state.url` of a guard or the `url` of a router event, use `getOriginalUrl()`:

```typescript
export const guard: CanActivateFn = (_route, state) =>
  inject(NgxTranslateRoutesService).getOriginalUrl(state.url) !== '/about'
```

It only knows the languages loaded so far.

## Route Properties

Configure individual routes with Angular's own properties:

| Property               | Type      | Description                                                                                      |
| ---------------------- | --------- | ------------------------------------------------------------------------------------------------ |
| `title`                | `string`  | Translation key for the page title (`titles.<value>`). Shown as written if it has no translation |
| `data.skipTranslation` | `boolean` | Skip title and route translation for this route                                                  |

```typescript
const routes: Routes = [
  {
    path: 'about',
    component: AboutComponent,
    title: 'about', // → titles.about
  },
  {
    path: 'dashboard',
    title: 'Dashboard',
    component: DashboardComponent,
    data: { skipTranslation: true }, // → not translated
  },
]
```
