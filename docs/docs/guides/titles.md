---
id: titles
title: Page Titles
sidebar_position: 0
---

# Page Titles

The library sets `document.title` from your translation files through Angular's [`TitleStrategy`](https://angular.dev/api/router/TitleStrategy). The router calls it after every navigation, on the browser and on the server, so there is nothing to wire up: `provideNgxTranslateRoutes()` registers it.

## How the lookup works

The `title` of a route is a **key**, not the final text. The library puts the prefix in front of it (`titles` by default) and looks it up in the translation file of the active language:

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

| URL        | Language | `document.title` |
| ---------- | -------- | ---------------- |
| `/about`   | `en`     | `About Us`       |
| `/about`   | `es`     | `Sobre Nosotros` |
| `/users/7` | `en`     | `User Profile 7` |

- **Route params** are available as interpolation parameters. Name the placeholder like the route param (`:userId` → `{{userId}}`).
- When the language changes, the title is translated again.
- A route without a `title` keeps the title that was already set.
- Nested routes use the title of the deepest one.

## Titles that are not keys

A title with no translation is shown as written, so a plain `title: 'Dashboard'` works:

```typescript
{ path: 'dashboard', component: DashboardComponent, title: 'Dashboard' }
```

To skip the lookup for a route explicitly, set `skipTranslation`:

```typescript
{
  path: 'dashboard',
  component: DashboardComponent,
  title: 'Dashboard',
  data: { skipTranslation: true },
}
```

:::note Title resolvers
Angular also accepts a function as `title`. Whatever it returns is used as the key, and shown as written if there is no such key. If the function already returns a translated text, add `skipTranslation`.
:::

## Change the prefix

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withTitleTranslation({ keyPrefix: 'pages' }), // → pages.about
)
```

## Turn it off

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withoutTitleTranslation(),
)
```

Angular's default strategy then sets the title. This is also the way to use your own `TitleStrategy`.

## `data.title` is deprecated

In v3 the key was set with `data: { title: 'about' }`. That still works in v4 when a route has no `title`, but it logs a warning once per route in development, and it will be removed in v5. If a route has both, `title` wins.

```typescript
// Before
{ path: 'about', component: AboutComponent, data: { title: 'about' } }

// After
{ path: 'about', component: AboutComponent, title: 'about' }
```
