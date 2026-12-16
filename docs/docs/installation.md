---
id: installation
title: Installation
sidebar_position: 2
---

# Installation

## Requirements

- Angular **21+**
- `@ngx-translate/core` **18+**

On an older Angular or ngx-translate, stay on [version 3](/3.x/installation).

## Install

```bash
npm install ngx-translate-routes @ngx-translate/core @ngx-translate/http-loader
```

```bash
pnpm add ngx-translate-routes @ngx-translate/core @ngx-translate/http-loader
```

## Translation File Structure

Create translation files at `src/assets/i18n/en.json` and `src/assets/i18n/es.json` (or any locale you support).

The library expects two top-level keys by default: `routes` and `titles`.

```json title="src/assets/i18n/en.json"
{
  "titles": {
    "about": "About Us",
    "myaccount": "My Account",
    "users": {
      "root": "Users",
      "profile": "User Profile"
    }
  },
  "routes": {
    "about": {
      "root": "about"
    },
    "myaccount": "myAccount",
    "users": "users"
  }
}
```

```json title="src/assets/i18n/es.json"
{
  "titles": {
    "about": "Sobre Nosotros",
    "myaccount": "Mi Cuenta",
    "users": {
      "root": "Usuarios",
      "profile": "Perfil de Usuario"
    }
  },
  "routes": {
    "about": {
      "root": "sobreNosotros"
    },
    "myaccount": "miCuenta",
    "users": "usuarios"
  }
}
```

:::tip Route keys
For routes with child segments, use an object with a `root` key for the parent segment. The default language usually maps keys to their original Angular route path.
:::

## Route Configuration

Give every route you want to translate a `title`. It is a key under `titles` in your translation file.

```typescript title="app.routes.ts"
export const routes: Routes = [
  {
    path: 'about',
    component: AboutComponent,
    title: 'about', // → titles.about
  },
  {
    path: 'myAccount',
    component: MyAccountComponent,
    title: 'myaccount', // → titles.myaccount
  },
  // Keep a title as written
  {
    path: 'dashboard',
    title: 'Dashboard',
    component: DashboardComponent,
    data: { skipTranslation: true },
  },
]
```

See [Page Titles](guides/titles) for dynamic titles and how the lookup works.

:::warning `data.title` is deprecated
The v3 way, `data: { title: 'about' }`, still works in v4 but logs a warning in development and will be removed in v5.
:::
