---
id: ssr
title: Configuración SSR
sidebar_position: 2
---

# Server-Side Rendering (SSR)

NgxTranslateRoutes es compatible con `@angular/ssr`. Agrega al provider la función `withSsr()` del entry point `ngx-translate-routes/ssr`, para que el servidor también traduzca las rutas.

## app.config.ts (compartido)

`withSsr()` funciona tanto en el navegador como en el servidor, así que colócala en la configuración compartida, no en `app.config.server.ts`:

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

No necesita cambios. La configuración compartida ya cubre el servidor:

```typescript title="app.config.server.ts"
import { mergeApplicationConfig, ApplicationConfig } from '@angular/core'
import { provideServerRendering } from '@angular/ssr'
import { appConfig } from './app.config'

const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering()],
}

export const config = mergeApplicationConfig(appConfig, serverConfig)
```

## Cómo Funciona la Detección de Rutas en SSR

En el servidor, Angular recibe una URL ya traducida (p.ej. `/es/sobreNosotros`). La librería:

1. Recorre `availableLanguages` buscando una coincidencia de traducción en la clave `routes`
2. Encuentra el path original de Angular (`about`)
3. Registra una ruta de redirección: `/es/sobreNosotros` → `about`
4. Angular renderiza el componente correcto

El título de la página lo pone el mismo `TitleStrategy` que en el navegador, así que el servidor lo renderiza ya traducido. Mira [Títulos de página](titles).

## Apps solo cliente

Sin SSR, deja fuera `withSsr()`. El mismo `provideNgxTranslateRoutes(...)` funciona sin servidor y sin hidratación.

## Hidratación

`provideClientHydration()` debe estar incluido en la configuración del navegador para que `TransferState` de Angular funcione correctamente en el traspaso SSR→navegador.
