<p align="center">
  <a href="https://res.cloudinary.com/dyjeeqbka/image/upload/f_auto,q_auto/szhkufmiepgenndxgwzb">
    <img src="https://res.cloudinary.com/dyjeeqbka/image/upload/f_auto,q_auto/szhkufmiepgenndxgwzb" alt="Plume UI logo" width="300" />
  </a>
</p>

# NgxTranslateRoutes

![pipeline status](https://github.com/darioegb/ngx-translate-routes/actions/workflows/ci.yml/badge.svg)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=darioegb_ngx-translate-routes&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=darioegb_ngx-translate-routes)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=darioegb_ngx-translate-routes&metric=coverage)](https://sonarcloud.io/summary/new_code?id=darioegb_ngx-translate-routes)
[![Vulnerabilities](https://sonarcloud.io/api/project_badges/measure?project=darioegb_ngx-translate-routes&metric=vulnerabilities)](https://sonarcloud.io/summary/new_code?id=darioegb_ngx-translate-routes)
![NPM Unpacked Size](https://img.shields.io/npm/unpacked-size/ngx-translate-routes?labelColor=%235C5C5C&color=%2320AA1B)
![npm bundle size](https://img.shields.io/bundlephobia/minzip/ngx-translate-routes?labelColor=%235C5C5C&color=%2320AA1B)
![NPM Version](https://img.shields.io/npm/v/ngx-translate-routes?label=npm%20package&labelColor=%235C5C5C&color=%2320AA1B)

📖 **[Official Documentation](https://darioegb.github.io/ngx-translate-routes/)**

## Features

- Translates route paths and page titles with `@ngx-translate/core`.
- Language in the path: `/es/sobreNosotros`.
- Works with Angular SSR.
- One provider, `provideNgxTranslateRoutes()`, plus tree-shakable `withX()` features.

> **Upgrading from v3?** See the [migration guide](https://darioegb.github.io/ngx-translate-routes/migration/v3-to-v4).

## Dependencies

Latest version available for each version of Angular

| ngx-translate | Angular      |
| ------------- | ------------ |
| 4.2.1         | 21.x to 22.x |
| 4.2.0         | 21.x to 22.x |
| 4.1.0         | 21.x to 22.x |
| 4.0.2         | 21.x to 22.x |
| 4.0.1         | 21.x to 22.x |
| 4.0.0         | 21.x to 22.x |
| 3.1.2         | 18.x to 22.x |
| 3.1.1         | 18.x to 22.x |
| 3.1.0         | 18.x to 22.x |
| 3.0.0         | 18.x to 22.x |
| 2.4.0         | 16.x to 21.x |
| 2.3.6         | 16.x to 21.x |
| 2.3.5         | 16.x to 21.x |
| 2.3.4         | 16.x to 21.x |
| 2.3.3         | 16.x to 21.x |
| 2.3.2         | 16.x to 19.x |
| 2.3.1         | 16.x to 19.x |
| 2.3.0         | 16.x to 19.x |
| 2.2.1         | 16.x to 19.x |
| 2.2.0         | 16.x to 19.x |
| 2.1.4         | 16.x to 18.x |
| 2.1.3         | 16.x to 18.x |
| 2.1.2         | 16.x to 18.x |
| 2.1.1         | 16.x to 18.x |
| 2.1.0         | 16.x to 18.x |
| 2.0.1         | 16.x to 18.x |
| 2.0.0         | 16.x to 18.x |
| 1.4.0         | 13.x to 15.x |
| 1.3.0         | 8.x to 12.x  |
| 1.2.0         | 9.x 8.x 7.x  |
| 1.1.0         | 9.x 8.x 7.x  |
| 1.0.2         | 9.x 8.x 7.x  |
| 1.0.0         | 9.x 8.x 7.x  |
| 0.1.0         | 9.x 8.x 7.x  |

## Live Example

The showcase app in this repository runs in two modes from the same code, with SSR and client-only. Try it in the [documentation](https://darioegb.github.io/ngx-translate-routes/), or run it locally (see [Test](#test)).

## Install

```bash
npm install ngx-translate-routes @ngx-translate/core @ngx-translate/http-loader
```

Requires Angular 21+ and `@ngx-translate/core` 18+. For older versions, use ngx-translate-routes 3.

## Setup

**Step 1:** Add `provideNgxTranslateRoutes` to your application config, next to the ngx-translate configuration.

```typescript
import { ApplicationConfig } from '@angular/core'
import { provideRouter } from '@angular/router'
import { provideHttpClient, withFetch } from '@angular/common/http'
import { provideTranslateService } from '@ngx-translate/core'
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader'
import { provideNgxTranslateRoutes } from 'ngx-translate-routes'

import { routes } from './app.routes'

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withFetch()),
    provideRouter(routes),
    provideTranslateService({
      fallbackLang: 'en',
      loader: provideTranslateHttpLoader({
        prefix: '/assets/i18n/',
        suffix: '.json',
      }),
    }),
    provideNgxTranslateRoutes({ availableLanguages: ['en', 'es'] }),
  ],
}
```

`availableLanguages` must list every language the app supports, so the library can recognise a language in a URL.

### Configuration

The config only has three options:

| Option               | Default     | Description                                          |
| -------------------- | ----------- | ---------------------------------------------------- |
| `availableLanguages` | `['en']`    | Every language the app supports                      |
| `routePrefix`        | `'routes'`  | Top-level key of the route paths in the translations |
| `onError`            | `undefined` | Called when a translation fails                      |

Everything else is a feature, passed after the config:

| Feature                                                     | What it does                                                        |
| ----------------------------------------------------------- | ------------------------------------------------------------------- |
| `withLanguageInPath({ includeDefault })`                    | Puts the language in the URL: `/es/sobreNosotros`                   |
| `withQueryParamsTranslation({ routeSuffix, paramsSuffix })` | Translates query parameter names                                    |
| `withRouteTranslationStrategy(strategy, routes)`            | Resolves the key of some routes with your own function              |
| `withCookieCache({ expirationDays, sameSite })`             | Keeps the translated URL history in cookies, not `localStorage`     |
| `withSeoLinks({ origin, queryParams })`                     | Adds the `canonical` and `hreflang` links of the page (since 4.2.0) |
| `withTitleTranslation({ keyPrefix })`                       | Changes where titles are looked up (`titles` by default)            |
| `withoutTitleTranslation()`                                 | Leaves the page title to Angular                                    |
| `withSsr()` from `ngx-translate-routes/ssr`                 | Translates routes on the server                                     |

```typescript
import {
  provideNgxTranslateRoutes,
  withLanguageInPath,
  withCookieCache,
} from 'ngx-translate-routes'

provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath({ includeDefault: true }),
  withCookieCache({ expirationDays: 7 }),
)
```

### Server-Side Rendering (SSR)

Add `withSsr()` from the `ngx-translate-routes/ssr` entry point. Put it in the shared `app.config.ts`, it works in the browser and the server:

```typescript
import { provideNgxTranslateRoutes } from 'ngx-translate-routes'
import { withSsr } from 'ngx-translate-routes/ssr'

provideNgxTranslateRoutes({ availableLanguages: ['en', 'es'] }, withSsr())
```

**Step 2:** Add the translations in a JSON file for each language. Every property is named after the route it describes, for example:

```javascript
  // assets/i18n/en.json
  {
    "titles": {
        "about": "About Us",
        "users": {
            "root": "Users",
            "profile": "User Profile",
            "myaccount": "List Users"
        }
    },
    "routes": {
        "about": "aboutUs",
        "myaccount": "myAccount"
    }
  }
```

## Use

Give your routes a `title` that is a key under `titles`:

```typescript
// app.routes.ts
const routes: Routes = [
  { path: 'about', component: AboutComponent, title: 'about' },
  { path: 'profile', component: MyprofileComponent, title: 'profile' },
  { path: 'myaccount', component: MyaccountComponent, title: 'myaccount' },
  { path: 'dashboard', component: DashboardComponent, title: 'Dashboard' },
]
```

`title: 'about'` is replaced with the `titles.about` value of the active language, **About Us** in the JSON of step 2. The page title is set by an Angular `TitleStrategy`, so it follows every navigation and also works on the server. A title with no translation, like `Dashboard`, is shown as written.

To translate routes, add an object for them in the translation file, as in step 2. The key must be the same as the route path.

> `data: { title: 'about' }`, the v3 way of naming the key, still works but is deprecated and will be removed in v5.

### Dynamic Title

If you have a dynamic route similar to the following:

```typescript
{
  path: 'profile/:userId',
  component: ProfileComponent,
  title: 'users.profile',
}
```

In the translation file use the same name as the route param, and the library replaces it with the value:

```javascript
// assets/i18n/en.json
{
  "titles": {
    "users": {
      "profile": "User Profile {{userId}}",
    }
  },
  // others translations
}
```

### Query params translation

Skip this if you only want to translate the path and keep the original query parameter names.

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  // Optional: { routeSuffix: 'customRoot', paramsSuffix: 'customParams' }
  withQueryParamsTranslation(),
)
```

```javascript
  // assets/i18n/en.json
  {
    "routes": {
      //  translations
      "example": {
        "root": "example",
        "params": {
          "param1": "paramOne"
        }
      }
    }
  }
```

With the optional suffixes, the keys of the JSON are `customRoot` and `customParams` instead of `root` and `params`.

### Customizing Route & Title paths

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'], routePrefix: 'customRoutes' },
  withTitleTranslation({ keyPrefix: 'customTitles' }),
)
```

```javascript
  // assets/i18n/en.json
  {
    "customTitles": {
      // translations
    },
    "customRoutes": {
      //  translations
    }
  }
```

### Customizing route translation strategy

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withRouteTranslationStrategy((path: string) => `new-${path}`, ['products']),
)
```

Only the `products` routes use the function. For other routes, the default translation is used.

### Reacting to a language change

Subscribe to `languageChange$`. It emits when the route and the title have been translated for the new language:

```typescript
import { inject } from '@angular/core'
import { NgxTranslateRoutesService } from 'ngx-translate-routes'

inject(NgxTranslateRoutesService).languageChange$.subscribe(() => {
  // reload translated data, notify components...
})
```

### Links to other languages

> [!NOTE]
> `translateUrl()` is available since **v4.1.0**.

`translateUrl()` gives the URL of a route in another language, without changing the current one, for example for the links of a language selector:

```typescript
inject(NgxTranslateRoutesService).translateUrl('/about', 'es') // Promise<'/es/sobreNosotros'>
```

### SEO links

> [!NOTE]
> `withSeoLinks()` is available since **v4.2.0**.

`withSeoLinks()` keeps the `canonical` and `hreflang` links of the current page in the `<head>`, also on the server:

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath({ includeDefault: true }),
  withSeoLinks({ origin: 'https://example.com' }),
)
```

### Customizing cache strategy

The translated URL history is kept in `localStorage`. Use `withCookieCache` to keep it in cookies, with an optional expiration:

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withCookieCache({ expirationDays: 30, sameSite: 'Lax' }),
)
```

### The original URL

> [!NOTE]
> `originalUrl` and `getOriginalUrl()` are available since **v4.3.0**.

To know the URL your routes are written with, the same in every language, use these instead of comparing `router.url` with text. In v5 `router.url` will be the translated URL:

```typescript
const translateRoutes = inject(NgxTranslateRoutesService)

translateRoutes.originalUrl() // a signal: '/about' on /es/sobreNosotros
translateRoutes.getOriginalUrl(state.url) // for the URL of a guard or a router event
```

## Language in Path

To add the language as part of the route path, use `withLanguageInPath`:

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath({ includeDefault: true }),
)
```

### Example JSON Configuration

```javascript
// assets/i18n/en.json
{
  "routes": {
    "about": "aboutUs",
    "contact": "contactUs"
  }
}

// assets/i18n/es.json
{
  "routes": {
    "about": "sobreNosotros",
    "contact": "contacto"
  }
}
```

With this configuration:

- Routes include the language in the path, e.g., `/en/aboutUs` or `/es/sobreNosotros`.
- With `includeDefault: true` the default language (e.g., `en`) also appears in the path, such as `/en/aboutUs`. Without it, the default language is not included (e.g., `/aboutUs`).

## Test

The repository includes a showcase app (`projects/ngx-translate-routes-showcase`) that runs in two modes from the same code:

- **SSR** (default): uses `withSsr()` from `ngx-translate-routes/ssr`.
- **Client-only**: the same provider without `withSsr()`, with no server and no hydration.

### Running the showcase

1. Clone the repository and navigate to the project directory.
2. Install the dependencies:

```bash
pnpm install
```

3. Start the showcase:

```bash
pnpm start          # SSR
pnpm start:client   # client-only
```

Then open `http://localhost:4200`.

## License

MIT

---

> Github [@darioegb](https://github.com/darioegb) &nbsp;&middot;&nbsp;
