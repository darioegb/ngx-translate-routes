---
id: v4-to-v5
title: Migración a v5
sidebar_position: 0
---

# Migrando de v4 a v5

v5 traduce las URLs dentro del router, en vez de reescribirlas después de cada navegación. Los links tienen su URL traducida, no se guarda nada en el navegador y SSR no necesita configuración. Requiere Angular 22.

## Lista de pasos

1. Actualiza a Angular 22 o superior.
2. Quita `withCookieCache()` y `withSsr()`. Están obsoletas y no hacen nada, así que puede esperar.
3. Reemplaza `data: { title }` por `title` en tus rutas.
4. Busca código que compare con un texto `router.url`, o la URL de un evento del router o de un guard.

:::warning
Los dos últimos pasos fallan sin dar un error. Para el último, busca en tu app `router.url`, `state.url`, `urlAfterRedirects` y `event.url`.
:::

:::tip
Haz los pasos 3 y 4 antes de actualizar. `title` funciona en v4, y `originalUrl` y `getOriginalUrl()` están desde la **v4.3.0**, con el mismo resultado.
:::

## Requisitos

| Paquete               | v4     | v5     |
| --------------------- | ------ | ------ |
| `@angular/*`          | `>=21` | `>=22` |
| `@ngx-translate/core` | `>=18` | `>=18` |

## `router.url` es la URL traducida

En v4 `router.url` era la ruta original, mientras la barra de direcciones mostraba la traducida. En v5 son la misma. Para la original, usa `originalUrl`:

```typescript
// Antes (v4)
if (this.router.url === '/about') { ... }

// Después (v5)
private readonly translateRoutes = inject(NgxTranslateRoutesService)

if (this.translateRoutes.originalUrl() === '/about') { ... }
```

Lo mismo vale para las URLs que el router da a los guards y eventos. Conviértelas con `getOriginalUrl()`:

```typescript
// Antes (v4)
filter((event) => event.urlAfterRedirects.startsWith('/users'))

// Después (v5)
filter((event) =>
  translateRoutes.getOriginalUrl(event.urlAfterRedirects).startsWith('/users'),
)
```

Si envías las páginas vistas a una herramienta de analytics, ahora llevan la URL traducida, una por idioma. Envía `originalUrl()` para mantenerlas juntas.

Esto no necesita cambios:

- `routerLink`, `routerLinkActive`, `router.navigate()` y `router.navigateByUrl()` con las rutas originales.
- `router.isActive('/about', ...)`.
- Guardar `router.url` o `state.url` para volver más tarde, incluso en otro idioma.

## Funciones obsoletas

`withCookieCache()` y `withSsr()` no tienen efecto en v5, y se eliminarán en v6 junto con el entry point `ngx-translate-routes/ssr`:

| v4                                        | v5                                                    |
| ----------------------------------------- | ----------------------------------------------------- |
| `withCookieCache()`                       | Quítala. No se guarda ninguna URL, ni en cookies      |
| `withSsr()` de `ngx-translate-routes/ssr` | Quítala. Las rutas siempre se traducen en el servidor |

```typescript
// Antes (v4)
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath(),
  withCookieCache(),
  withSsr(),
)

// Después (v5)
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath(),
)
```

v4 guardaba las URLs visitadas en el navegador con el nombre `lastLocationPath`, en `localStorage` o en una cookie. v5 no lo lee ni lo borra.

## `data.title` se eliminó

Estaba obsoleto en v4. Usa el `title` de la ruta:

```typescript
// Antes (v4)
{ path: 'about', component: AboutComponent, data: { title: 'about' } }

// Después (v5)
{ path: 'about', component: AboutComponent, title: 'about' }
```

## Una app con su propio `UrlSerializer`

La librería provee el `UrlSerializer` de Angular. Una app que provee el suyo no puede usar los dos.

## Cambios de comportamiento

- **Los query params tienen su nombre original en tu código**, también al abrir directamente una URL traducida. En v4 el componente recibía el nombre traducido.
- **Una página que no existe** (la ruta `**`) conserva su path tal cual. En v4 se traducían sus segmentos.
- **El valor de un parámetro** tampoco se traduce en las rutas lazy, salvo en las de un NgModule que aún no se cargó.
