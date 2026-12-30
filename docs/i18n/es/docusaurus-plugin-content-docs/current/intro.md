---
id: intro
slug: /
title: Introducción
sidebar_position: 1
---

import LiveDemo from '@site/src/components/LiveDemo'

# NgxTranslateRoutes

[![CI](https://github.com/darioegb/ngx-translate-routes/actions/workflows/ci.yml/badge.svg)](https://github.com/darioegb/ngx-translate-routes/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/ngx-translate-routes?label=npm%20package&labelColor=%235C5C5C&color=%2320AA1B)](https://www.npmjs.com/package/ngx-translate-routes)

**NgxTranslateRoutes** es una librería para Angular que traduce automáticamente las rutas de URL y los títulos de página usando [@ngx-translate/core](https://github.com/ngx-translate/core).

## Características

- ✅ **Traducción de rutas** — reemplaza los segmentos de URL con sus traducciones
- ✅ **Traducción de títulos** — un `TitleStrategy` que actualiza `document.title` desde tus archivos de traducción
- ✅ **Idioma en la URL** — agrega el locale activo a las URLs (`/es/mi-ruta`)
- ✅ **Soporte SSR** — compatible con `@angular/ssr`
- ✅ **Traducción de query params** — traduce los nombres de parámetros de consulta
- ✅ **Estrategias personalizadas** — sobreescribe la lógica de traducción por ruta
- ✅ **Links reales** — `routerLink` tiene la URL traducida en su `href`
- ✅ **Un solo provider** — `provideNgxTranslateRoutes()` más funciones `withX()` que el bundler puede descartar

## Ejemplos en Vivo

Probá la librería acá mismo - es la misma app de showcase que vive en el repo:

<LiveDemo />

El showcase funciona en dos modos con el mismo código: con SSR y solo cliente. Su código está en la carpeta [`projects/ngx-translate-routes-showcase`](https://github.com/darioegb/ngx-translate-routes/tree/main/projects/ngx-translate-routes-showcase) del repositorio.

## Cómo Funciona

La librería le da al router de Angular su propio `UrlSerializer`, la pieza que convierte una URL en una ruta y al revés. El router sigue trabajando con las rutas que escribiste, y cada URL que lee o escribe se traduce con tus archivos de `@ngx-translate`. Los títulos pasan por un `TitleStrategy`, que el propio router invoca.

```
Se abre /es/sobreNosotros, o se hace clic en routerLink="/about"
    ├─▶ UrlSerializer lee     /es/sobreNosotros → /about   (la ruta que busca el router)
    ├─▶ UrlSerializer escribe /about → /es/sobreNosotros   (barra de direcciones y links)
    └─▶ TitleStrategy traduce titles.about → 'Sobre Nosotros'   (document.title)
```

## Compatibilidad

Última versión disponible para cada versión de Angular

| ngx-translate-routes | Angular     |
| -------------------- | ----------- |
| 4.2.1                | 21.x a 22.x |
| 4.2.0                | 21.x a 22.x |
| 4.1.0                | 21.x a 22.x |
| 4.0.2                | 21.x a 22.x |
| 4.0.1                | 21.x a 22.x |
| 4.0.0                | 21.x a 22.x |
| 3.1.2                | 18.x a 22.x |
| 3.1.1                | 18.x a 22.x |
| 3.1.0                | 18.x a 22.x |
| 3.0.0                | 18.x a 22.x |
| 2.4.0                | 16.x a 21.x |
| 2.3.6                | 16.x a 21.x |
| 2.3.5                | 16.x a 21.x |
| 2.3.4                | 16.x a 21.x |
| 2.3.3                | 16.x a 21.x |
| 2.3.2                | 16.x a 19.x |
| 2.3.1                | 16.x a 19.x |
| 2.3.0                | 16.x a 19.x |
| 2.2.1                | 16.x a 19.x |
| 2.2.0                | 16.x a 19.x |
| 2.1.4                | 16.x a 18.x |
| 2.1.3                | 16.x a 18.x |
| 2.1.2                | 16.x a 18.x |
| 2.1.1                | 16.x a 18.x |
| 2.1.0                | 16.x a 18.x |
| 2.0.1                | 16.x a 18.x |
| 2.0.0                | 16.x a 18.x |
| 1.4.0                | 13.x a 15.x |
| 1.3.0                | 8.x a 12.x  |
| 1.2.0                | 9.x 8.x 7.x |
| 1.1.0                | 9.x 8.x 7.x |
| 1.0.2                | 9.x 8.x 7.x |
| 1.0.0                | 9.x 8.x 7.x |
| 0.1.0                | 9.x 8.x 7.x |
