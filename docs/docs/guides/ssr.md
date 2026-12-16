---
id: ssr
title: SSR Setup
sidebar_position: 2
---

# Server-Side Rendering (SSR)

NgxTranslateRoutes supports `@angular/ssr`. Add the `withSsr()` feature from the dedicated `ngx-translate-routes/ssr` entry point to the provider, so the server can translate routes too.

## app.config.ts (shared)

`withSsr()` works in both the browser and the server, so place it in the shared config, not in `app.config.server.ts`:

```typescript title="app.config.ts"
import { ApplicationConfig } from '@angular/core'
import { provideRouter } from '@angular/router'
import { provideHttpClient, withFetch } from '@angular/common/http'
import { provideClientHydration } from '@angular/platform-browser'
import { provideTranslateService } from '@ngx-translate/core'
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader'
import {
  provideNgxTranslateRoutes,
  withLanguageInPath,
} from 'ngx-translate-routes'
// highlight-next-line
import { withSsr } from 'ngx-translate-routes/ssr'
import { routes } from './app.routes'

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withFetch()),
    provideRouter(routes),
    provideClientHydration(),
    provideTranslateService({
      fallbackLang: 'en',
      loader: provideTranslateHttpLoader({
        prefix: '/assets/i18n/',
        suffix: '.json',
      }),
    }),
    provideNgxTranslateRoutes(
      { availableLanguages: ['en', 'es'] },
      withLanguageInPath(),
      // highlight-next-line
      withSsr(),
    ),
  ],
}
```

## app.config.server.ts

No changes needed here. The shared config already covers the server:

```typescript title="app.config.server.ts"
import { mergeApplicationConfig, ApplicationConfig } from '@angular/core'
import { provideServerRendering } from '@angular/ssr'
import { appConfig } from './app.config'

const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering()],
}

export const config = mergeApplicationConfig(appConfig, serverConfig)
```

## How SSR Route Detection Works

On the server, Angular receives an already-translated URL (e.g. `/es/sobreNosotros`). The library:

1. Scans `availableLanguages` looking for a translation match in the `routes` key
2. Finds the original Angular path (`about`)
3. Registers a redirect route: `/es/sobreNosotros` → `about`
4. Angular renders the correct component

The page title is set by the same `TitleStrategy` as in the browser, so the server renders it already translated. See [Page Titles](titles).

## Client-only apps

Without SSR, leave `withSsr()` out. The same `provideNgxTranslateRoutes(...)` works with no server and no hydration.

## Hydration

`provideClientHydration()` must be included in the browser config so that Angular's `TransferState` works correctly during SSR→browser handoff.
