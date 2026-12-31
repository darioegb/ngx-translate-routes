---
id: standalone
title: Primeros Pasos
sidebar_position: 3
---

# Primeros Pasos

Agrega la librería a la configuración de tu aplicación. Se configura con un solo provider, `provideNgxTranslateRoutes()`, más funciones `withX()` opcionales.

## Configuración Básica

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

:::tip Define siempre `availableLanguages`
ngx-translate solo conoce los idiomas que ya cargó. La librería necesita la lista completa para reconocer un idioma en una URL, por ejemplo en un enlace compartido como `/es/sobreNosotros`.
:::

## Componente Raíz

Cambia el idioma con `TranslateService`. La librería reacciona al cambio y actualiza la URL y el título de la página.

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

Para reaccionar a un cambio de idioma en tu código, suscríbete a `languageChange$` de `NgxTranslateRoutesService`. Mira [Configuración](../configuration#reaccionar-a-un-cambio-de-idioma).

## Agregar Funcionalidades

Todo lo que va más allá de lo predeterminado es una función `withX()`, que se pasa después de la configuración:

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

Mira [Configuración](../configuration) para ver todas las opciones y funciones.
