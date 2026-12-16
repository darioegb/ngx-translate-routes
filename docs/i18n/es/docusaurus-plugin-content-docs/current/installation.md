---
id: installation
title: Instalación
sidebar_position: 2
---

# Instalación

## Requisitos

- Angular **21+**
- `@ngx-translate/core` **18+**

Con una versión anterior de Angular o de ngx-translate, quédate en la [versión 3](/3.x/installation).

## Instalar

```bash
npm install ngx-translate-routes @ngx-translate/core @ngx-translate/http-loader
```

```bash
pnpm add ngx-translate-routes @ngx-translate/core @ngx-translate/http-loader
```

## Estructura de Archivos de Traducción

Crea los archivos en `src/assets/i18n/en.json` y `src/assets/i18n/es.json`.

La librería usa por defecto dos claves principales: `routes` y `titles`.

```json title="src/assets/i18n/en.json"
{
  "titles": {
    "about": "About Us",
    "myaccount": "My Account"
  },
  "routes": {
    "about": { "root": "about" },
    "myaccount": "myAccount"
  }
}
```

```json title="src/assets/i18n/es.json"
{
  "titles": {
    "about": "Sobre Nosotros",
    "myaccount": "Mi Cuenta"
  },
  "routes": {
    "about": { "root": "sobreNosotros" },
    "myaccount": "miCuenta"
  }
}
```

## Configuración de Rutas

Dale un `title` a cada ruta que quieras traducir. Es una clave bajo `titles` en tu archivo de traducción:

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
  // Mantener un título tal cual
  {
    path: 'dashboard',
    title: 'Dashboard',
    component: DashboardComponent,
    data: { skipTranslation: true },
  },
]
```

Mira [Títulos de página](guides/titles) para los títulos dinámicos y cómo funciona la búsqueda.

:::warning `data.title` está deprecado
La forma de v3, `data: { title: 'about' }`, sigue funcionando en v4, pero muestra un aviso en desarrollo y se eliminará en v5.
:::
