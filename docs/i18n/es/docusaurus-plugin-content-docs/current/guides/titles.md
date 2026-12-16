---
id: titles
title: Títulos de página
sidebar_position: 0
---

# Títulos de página

La librería actualiza `document.title` desde tus archivos de traducción mediante el [`TitleStrategy`](https://angular.dev/api/router/TitleStrategy) de Angular. El router lo invoca después de cada navegación, tanto en el navegador como en el servidor, así que no hay nada que conectar: `provideNgxTranslateRoutes()` lo registra.

## Cómo funciona la búsqueda

El `title` de una ruta es una **clave**, no el texto final. La librería le antepone el prefijo (`titles` por defecto) y la busca en el archivo de traducción del idioma activo:

```typescript title="app.routes.ts"
export const routes: Routes = [
  { path: 'about', component: AboutComponent, title: 'about' },
  { path: 'users/:userId', component: UserComponent, title: 'users.profile' },
]
```

```json title="en.json"
{
  "titles": {
    "about": "About Us",
    "users": { "profile": "User Profile {{userId}}" }
  }
}
```

```json title="es.json"
{
  "titles": {
    "about": "Sobre Nosotros",
    "users": { "profile": "Perfil de Usuario {{userId}}" }
  }
}
```

| URL        | Idioma | `document.title` |
| ---------- | ------ | ---------------- |
| `/about`   | `en`   | `About Us`       |
| `/about`   | `es`   | `Sobre Nosotros` |
| `/users/7` | `en`   | `User Profile 7` |

- Los **params de la ruta** están disponibles como parámetros de interpolación. Nombra el marcador igual que el param de la ruta (`:userId` → `{{userId}}`).
- Cuando cambia el idioma, el título se traduce de nuevo.
- Una ruta sin `title` conserva el título que ya estaba puesto.
- En rutas anidadas se usa el título de la más profunda.

## Títulos que no son claves

Un título sin traducción se muestra tal cual, así que un simple `title: 'Dashboard'` funciona:

```typescript
{ path: 'dashboard', component: DashboardComponent, title: 'Dashboard' }
```

Para omitir la búsqueda en una ruta de forma explícita, usa `skipTranslation`:

```typescript
{
  path: 'dashboard',
  component: DashboardComponent,
  title: 'Dashboard',
  data: { skipTranslation: true },
}
```

:::note Resolvers de título
Angular también acepta una función como `title`. Lo que devuelva se usa como clave, y se muestra tal cual si esa clave no existe. Si la función ya devuelve un texto traducido, agrega `skipTranslation`.
:::

## Cambiar el prefijo

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withTitleTranslation({ keyPrefix: 'pages' }), // → pages.about
)
```

## Desactivarlo

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withoutTitleTranslation(),
)
```

Entonces el título lo pone el `TitleStrategy` por defecto de Angular. Esta también es la forma de usar tu propio `TitleStrategy`.

## `data.title` está deprecado

En v3 la clave se indicaba con `data: { title: 'about' }`. Eso sigue funcionando en v4 cuando una ruta no tiene `title`, pero muestra un aviso una vez por ruta en desarrollo y se eliminará en v5. Si una ruta tiene ambos, gana `title`.

```typescript
// Antes
{ path: 'about', component: AboutComponent, data: { title: 'about' } }

// Después
{ path: 'about', component: AboutComponent, title: 'about' }
```
