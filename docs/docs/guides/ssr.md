---
id: ssr
title: SSR Setup
sidebar_position: 2
---

# Server-Side Rendering (SSR)

NgxTranslateRoutes supports `@angular/ssr`. There is nothing to enable: the same provider translates routes in the browser and on the server.

## app.config.ts (shared)

Place the provider in the shared config, not in `app.config.server.ts`:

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

## How it works

On the server, Angular receives an already translated URL, such as `/es/sobreNosotros`. Before the router reads it, the library:

1. Takes the language from the prefix (`es`) and loads its translations. Without a prefix it looks the URL up in every one of `availableLanguages`.
2. Finds the original route (`/about`), which is what the router renders.

The links of the page are also sent translated: `routerLink="/about"` has `href="/es/sobreNosotros"` in the HTML. The page title is set by the same `TitleStrategy` as in the browser. See [Page Titles](titles).

## Client-only apps

The same `provideNgxTranslateRoutes(...)` works with no server and no hydration.
