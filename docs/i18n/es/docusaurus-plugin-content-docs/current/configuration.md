---
id: configuration
title: Referencia de Configuración
sidebar_position: 4
---

# Referencia de Configuración

```typescript
provideNgxTranslateRoutes(config?, ...features)
```

La configuración contiene las opciones que necesita toda app. Todo lo opcional es una **funcionalidad** (_feature_): una función `withX()` que se pasa después de la configuración. Las que no uses no entran en tu bundle.

Lo que se agregó después de la 4.0.0 indica desde qué versión está disponible. Todo lo demás funciona en cualquier 4.x.

## Configuración

| Opción               | Tipo                       | Por defecto | Descripción                                                                                                                                      |
| -------------------- | -------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `availableLanguages` | `string[]`                 | `['en']`    | Todos los idiomas que soporta la app. Se usa para reconocer un idioma en una URL (idioma en la URL, enlaces compartidos, SSR). Defínela siempre. |
| `routePrefix`        | `string`                   | `'routes'`  | Clave raíz en el archivo de traducción para las rutas                                                                                            |
| `onError`            | `(error: unknown) => void` | `undefined` | Se llama cuando falla una traducción, en vez de loguear con `console.error`                                                                      |

Pasar una opción que pasó a ser una función lanza un error que indica su reemplazo. Mira la [guía de migración](migration/v3-to-v4).

## Funcionalidades

| Función                                                     | Se importa de              | Qué hace                                                                                                   |
| ----------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `withLanguageInPath({ includeDefault })`                    | `ngx-translate-routes`     | Pone el idioma en la URL: `/es/sobreNosotros`. Mira la [guía](guides/language-in-path)                     |
| `withQueryParamsTranslation({ routeSuffix, paramsSuffix })` | `ngx-translate-routes`     | Traduce los nombres de los query params. Mira la [guía](guides/query-params)                               |
| `withRouteTranslationStrategy(strategy, routes)`            | `ngx-translate-routes`     | Resuelve la clave de algunas rutas con tu propia función. Mira la [guía](guides/custom-strategy)           |
| `withCookieCache({ expirationDays, sameSite })`             | `ngx-translate-routes`     | Guarda el historial de URLs traducidas en cookies. Mira la [guía](guides/caching)                          |
| `withSeoLinks({ origin, queryParams })`                     | `ngx-translate-routes`     | Agrega los links `canonical` y `hreflang` de la página. Desde la 4.2.0. Mira la [guía](guides/seo)         |
| `withTitleTranslation({ keyPrefix })`                       | `ngx-translate-routes`     | Cambia dónde se buscan los títulos. La traducción de títulos ya está activa. Mira la [guía](guides/titles) |
| `withoutTitleTranslation()`                                 | `ngx-translate-routes`     | Deja el título de la página a Angular                                                                      |
| `withSsr()`                                                 | `ngx-translate-routes/ssr` | Traduce las rutas en el servidor. Mira la [guía](guides/ssr)                                               |

| Opción de la función                     | Por defecto                                           |
| ---------------------------------------- | ----------------------------------------------------- |
| `withLanguageInPath({ includeDefault })` | `includeDefault: false`                               |
| `withQueryParamsTranslation()`           | `routeSuffix: 'root'`, `paramsSuffix: 'params'`       |
| `withCookieCache()`                      | `expirationDays: 30`, `sameSite: 'Lax'`               |
| `withSeoLinks()`                         | `origin`: el origen de la petición, `queryParams: []` |
| `withTitleTranslation()`                 | `keyPrefix: 'titles'`                                 |

## Ejemplos

### Mínimo

```typescript
provideNgxTranslateRoutes({ availableLanguages: ['en', 'es'] })
```

### Todo

```typescript
import {
  provideNgxTranslateRoutes,
  withLanguageInPath,
  withQueryParamsTranslation,
  withCookieCache,
} from 'ngx-translate-routes'
import { withSsr } from 'ngx-translate-routes/ssr'

provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath({ includeDefault: true }),
  withQueryParamsTranslation(),
  withCookieCache({ expirationDays: 7, sameSite: 'Strict' }),
  withSsr(),
)
```

### Prefijos de claves personalizados

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'], routePrefix: 'navigation.paths' },
  withTitleTranslation({ keyPrefix: 'navigation.titles' }),
)
```

### Dejar los títulos a Angular

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withoutTitleTranslation(),
)
```

### Manejo de errores

Por defecto, un fallo al traducir se loguea con `console.error`. Pasa `onError` para manejarlo tú mismo, por ejemplo para reportarlo a tu sistema de errores:

```typescript
provideNgxTranslateRoutes({
  availableLanguages: ['en', 'es'],
  onError: (error) => errorTrackingService.report(error),
})
```

## Reaccionar a un cambio de idioma

Inyecta `NgxTranslateRoutesService` y suscríbete a `languageChange$`. Emite cuando la ruta y el título ya se tradujeron al nuevo idioma.

```typescript
import { inject } from '@angular/core'
import { NgxTranslateRoutesService } from 'ngx-translate-routes'

const translateRoutes = inject(NgxTranslateRoutesService)
translateRoutes.languageChange$.subscribe(() => {
  console.log('Idioma cambiado y rutas re-traducidas')
})
```

:::note
`languageChange$` reemplaza al callback `onLanguageChange` de v3.
:::

## La URL original

:::info
`originalUrl` y `getOriginalUrl()` están disponibles desde **v4.3.0**.
:::

`NgxTranslateRoutesService` da la URL con la que están escritas tus rutas, que es la misma en todos los idiomas:

```typescript
const translateRoutes = inject(NgxTranslateRoutesService)

// En /es/sobreNosotros?tab=1
translateRoutes.originalUrl() // '/about?tab=1'
```

`originalUrl` es un signal, y vale `/` hasta que termina la primera navegación. Para cualquier otra URL, como el `state.url` de un guard o el `url` de un evento del router, usa `getOriginalUrl()`:

```typescript
export const guard: CanActivateFn = (_route, state) =>
  inject(NgxTranslateRoutesService).getOriginalUrl(state.url) !== '/about'
```

Solo conoce los idiomas cargados hasta ese momento.

:::tip
Úsalas en vez de comparar `router.url` con un texto. En el navegador `router.url` es la URL original, pero en el servidor puede ser la traducida, y en v5 siempre será la traducida.
:::

## Propiedades de Ruta

Configura cada ruta con las propiedades propias de Angular:

| Propiedad              | Tipo      | Descripción                                                                                   |
| ---------------------- | --------- | --------------------------------------------------------------------------------------------- |
| `title`                | `string`  | Clave de traducción del título (`titles.<valor>`). Se muestra tal cual si no tiene traducción |
| `data.skipTranslation` | `boolean` | Omite la traducción del título y de la ruta                                                   |
| `data.title`           | `string`  | **Deprecado.** La forma de v3 de indicar la clave del título. Se elimina en v5                |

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
    data: { skipTranslation: true }, // → sin traducción
  },
]
```
