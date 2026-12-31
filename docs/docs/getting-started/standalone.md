---
id: standalone
title: Getting Started
sidebar_position: 3
---

# Getting Started

Add the library to your application config. It is configured with one provider, `provideNgxTranslateRoutes()`, plus optional `withX()` features.

## Basic Setup

```typescript title="app.config.ts"
import { ApplicationConfig } from '@angular/core'
import { provideRouter } from '@angular/router'
import { provideHttpClient, withFetch } from '@angular/common/http'
import { provideTranslateService } from '@ngx-translate/core'
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader'
// highlight-next-line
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
    // highlight-next-line
    provideNgxTranslateRoutes({ availableLanguages: ['en', 'es'] }),
  ],
}
```

:::tip Always set `availableLanguages`
ngx-translate only knows the languages it has loaded so far. The library needs the complete list to recognise a language in a URL, for example in a shared link such as `/es/sobreNosotros`.
:::

## App Component

Switch the language through `TranslateService`. The library reacts to the change and updates the URL and the page title.

```typescript title="app.component.ts"
import { Component, inject } from '@angular/core'
import { TranslateService } from '@ngx-translate/core'

@Component({/* ... */})
export class AppComponent {
  private readonly translate = inject(TranslateService)

  switchLanguage(lang: string) {
    this.translate.use(lang)
  }
}
```

To react to a language change in your own code, subscribe to `languageChange$` of `NgxTranslateRoutesService`. See [Configuration](../configuration#reacting-to-a-language-change).

## Adding Features

Everything beyond the defaults is a feature, passed after the config:

```typescript
import {
  provideNgxTranslateRoutes,
  withLanguageInPath,
  withQueryParamsTranslation,
} from 'ngx-translate-routes'

provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath({ includeDefault: true }), // /en/about, /es/sobreNosotros
  withQueryParamsTranslation(),
)
```

See [Configuration](../configuration) for every option and feature.
