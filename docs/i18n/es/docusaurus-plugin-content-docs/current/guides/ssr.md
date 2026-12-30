---
id: ssr
title: Configuración SSR
sidebar_position: 2
---

# Server-Side Rendering (SSR)

NgxTranslateRoutes es compatible con `@angular/ssr`. No hay nada que activar: el mismo provider traduce las rutas en el navegador y en el servidor.

## app.config.ts (compartido)

Coloca el provider en la configuración compartida, no en `app.config.server.ts`:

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

## Cómo funciona

En el servidor, Angular recibe una URL ya traducida, como `/es/sobreNosotros`. Antes de que el router la lea, la librería:

1. Toma el idioma del prefijo (`es`) y carga sus traducciones. Sin prefijo, busca la URL en todos los `availableLanguages`.
2. Encuentra la ruta original (`/about`), que es la que el router renderiza.

Los links de la página también se envían traducidos: `routerLink="/about"` tiene `href="/es/sobreNosotros"` en el HTML. El título lo pone el mismo `TitleStrategy` que en el navegador. Mira [Títulos de página](titles).

## Apps solo cliente

El mismo `provideNgxTranslateRoutes(...)` funciona sin servidor y sin hidratación.
