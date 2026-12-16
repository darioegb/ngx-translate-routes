---
id: v3-to-v4
title: Migración a v4
sidebar_position: 0
---

# Migrando de v3 a v4

v4 tiene un solo provider y un conjunto de funciones `withX()`, elimina la API de NgModule y requiere Angular 21 y ngx-translate 18. La mayoría de las apps solo necesita cambiar `app.config.ts` y las rutas que usan `data.title`.

## Lista de pasos

1. Actualiza a Angular 21 o superior y a `@ngx-translate/core` 18 o superior.
2. Configura ngx-translate con `provideTranslateService()`.
3. Reemplaza `NgxTranslateRoutesModule` por `provideNgxTranslateRoutes()`.
4. Mueve las opciones que salieron de la configuración a su función `withX()`.
5. Reemplaza `provideNgxTranslateRoutesSsr()` por `withSsr()`.
6. Reemplaza `data: { title }` por `title` en tus rutas.
7. Reemplaza el callback `onLanguageChange` por `languageChange$`.

## Requisitos

| Paquete               | v3     | v4     |
| --------------------- | ------ | ------ |
| `@angular/*`          | `>=18` | `>=21` |
| `@ngx-translate/core` | `>=14` | `>=18` |

## Configurar ngx-translate 18

ngx-translate 18 eliminó `TranslateModule.forRoot()`. Configúralo con `provideTranslateService()` y el loader de `@ngx-translate/http-loader`:

```typescript
// Antes (v3)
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

// Después (v4)
provideTranslateService({
  fallbackLang: 'en',
  loader: provideTranslateHttpLoader({
    prefix: '/assets/i18n/',
    suffix: '.json',
  }),
})
```

El resto de los cambios de ngx-translate están en sus propias notas de versión.

## El módulo desaparece

`NgxTranslateRoutesModule` estaba deprecado en v3 y se eliminó.

```typescript
// Antes
NgxTranslateRoutesModule.forRoot({ ... })

// Después
provideNgxTranslateRoutes({ ... })
```

Si tu app todavía usa NgModules, agrega el provider a `providers` del `AppModule`, o a `bootstrapApplication`:

```typescript
@NgModule({
  providers: [provideNgxTranslateRoutes({ availableLanguages: ['en', 'es'] })],
})
export class AppModule {}
```

## La configuración se reparte en funciones

La configuración conserva tres opciones: `availableLanguages`, `routePrefix` y `onError`. Las demás se movieron:

| Opción de v3                                      | v4                                                          |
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
| `enableSsrRouteTranslation`                       | `withSsr()` de `ngx-translate-routes/ssr`                   |
| `enableRouteTranslate`                            | Eliminada. La traducción de rutas siempre está activa       |
| `onLanguageChange`                                | Eliminada. Usa `languageChange$`                            |

**Antes (v3):**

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

**Después (v4):**

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath({ includeDefault: true }),
  withCookieCache({ expirationDays: 7 }),
  withTitleTranslation({ keyPrefix: 'pages' }),
)
```

:::tip Las opciones eliminadas fallan con un mensaje claro
Pasar una opción de v3 a la configuración lanza un error que indica su reemplazo, por ejemplo `enableLanguageInPath` (use `withLanguageInPath()`). No tienes que buscarlas a mano.
:::

## SSR

`provideNgxTranslateRoutesSsr()` se eliminó. El entry point `ngx-translate-routes/ssr` ahora solo exporta la función `withSsr()`:

```typescript
// Antes (v3)
import { provideNgxTranslateRoutesSsr } from 'ngx-translate-routes/ssr'

provideNgxTranslateRoutesSsr({
  enableLanguageInPath: true,
  availableLanguages: ['en', 'es'],
})

// Después (v4)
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

Mira la [guía de SSR](../guides/ssr).

## Los títulos usan `TitleStrategy`

El título ahora lo pone un `TitleStrategy` de Angular, así que sigue al router tanto en el navegador como en el servidor. Usa el `title` de Angular para la clave:

```typescript
// Antes (v3)
{ path: 'about', component: AboutComponent, data: { title: 'about' } }

// Después (v4)
{ path: 'about', component: AboutComponent, title: 'about' }
```

- `data.title` sigue funcionando como respaldo, pero muestra un aviso en desarrollo y se elimina en v5. Si una ruta tiene ambos, gana `title`.
- Un título que no tiene traducción se muestra tal cual.
- Si tu app tiene su propio `TitleStrategy`, agrega `withoutTitleTranslation()` y conserva el tuyo.

Mira [Títulos de página](../guides/titles).

## Callback de cambio de idioma

```typescript
// Antes (v3)
provideNgxTranslateRoutes({
  onLanguageChange: () => console.log('cambió'),
})

// Después (v4)
inject(NgxTranslateRoutesService).languageChange$.subscribe(() => {
  console.log('cambió')
})
```

## Ya no se exporta

Son internos y ya no forman parte de la API pública. Si dependías de alguno, abre un issue:

- `DEFAULT_CONFIG`
- `NGX_TRANSLATE_ROUTES_CONFIG`
- `NgxTranslateRoutesStateService`
- los tipos `RoutePath` y `PreloadedRoute`
- `provideNgxTranslateRoutesSsr`

## Cambios de comportamiento

Corrigen errores, así que puedes notarlos sin cambiar código:

- **Las URLs traducidas abiertas directamente** (un enlace compartido, una pestaña nueva, una primera visita) se resuelven en vez de terminar en la ruta de no encontrado, incluidas las URLs `/en/profile` que genera la propia librería.
- **Solo un idioma disponible se lee como prefijo de idioma.** Una ruta como `/me/profile` ya no se confunde con uno, y las regiones como `pt-BR` funcionan. Asegúrate de que `availableLanguages` liste todos los idiomas de la app.
- **El primer cambio de idioma después del arranque se procesa.** En v3 podía ignorarse.
- **Los títulos con params de ruta** se guardan en caché por params. En v3, `/users/2` podía mostrar el título de `/users/1`.
- **Los valores de las cookies se codifican como URL**, y las cookies escritas por versiones anteriores se siguen leyendo.
- **Los datos guardados ilegibles** (una cookie o una entrada de `localStorage` corrupta) se tratan como vacíos en vez de lanzar un error.
