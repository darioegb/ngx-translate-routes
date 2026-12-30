---
id: intro
slug: /
title: Introduction
sidebar_position: 1
---

import LiveDemo from '@site/src/components/LiveDemo'

# NgxTranslateRoutes

[![CI](https://github.com/darioegb/ngx-translate-routes/actions/workflows/ci.yml/badge.svg)](https://github.com/darioegb/ngx-translate-routes/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/ngx-translate-routes?label=npm%20package&labelColor=%235C5C5C&color=%2320AA1B)](https://www.npmjs.com/package/ngx-translate-routes)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=darioegb_ngx-translate-routes&metric=coverage)](https://sonarcloud.io/summary/new_code?id=darioegb_ngx-translate-routes)

**NgxTranslateRoutes** is an Angular library that automatically translates route paths and page titles using [@ngx-translate/core](https://github.com/ngx-translate/core).

## Features

- ✅ **Route translation** — automatically replaces URL segments with translated values
- ✅ **Title translation** — a `TitleStrategy` that sets `document.title` from your translation files
- ✅ **Language in path** — prepends the active locale to URLs (`/es/mi-ruta`)
- ✅ **SSR support** — works with `@angular/ssr`
- ✅ **Query param translation** — optionally translates query parameter names
- ✅ **Custom strategies** — override translation logic per route
- ✅ **Real links** — `routerLink` has the translated URL in its `href`
- ✅ **One provider** — `provideNgxTranslateRoutes()` plus tree-shakable `withX()` features

## Live Examples

Try the library right here - this is the same showcase app that lives in the repo:

<LiveDemo />

The showcase runs in two modes from the same code: with SSR and client-only. Its source is in the [`projects/ngx-translate-routes-showcase`](https://github.com/darioegb/ngx-translate-routes/tree/main/projects/ngx-translate-routes-showcase) folder of the repository.

## How It Works

The library gives Angular's router its own `UrlSerializer`, the piece that turns a URL into a route and back. The router keeps working with the routes you wrote, and every URL it reads or writes is translated with your `@ngx-translate` files. Page titles go through a `TitleStrategy`, which the router calls itself.

```
/es/sobreNosotros opened, or routerLink="/about" clicked
    ├─▶ UrlSerializer reads  /es/sobreNosotros → /about   (the route the router matches)
    ├─▶ UrlSerializer writes /about → /es/sobreNosotros   (address bar and links)
    └─▶ TitleStrategy translates titles.about → 'Sobre Nosotros'   (document.title)
```

## Compatibility

Latest version available for each version of Angular

| ngx-translate-routes | Angular      |
| -------------------- | ------------ |
| 4.2.1                | 21.x to 22.x |
| 4.2.0                | 21.x to 22.x |
| 4.1.0                | 21.x to 22.x |
| 4.0.2                | 21.x to 22.x |
| 4.0.1                | 21.x to 22.x |
| 4.0.0                | 21.x to 22.x |
| 3.1.2                | 18.x to 22.x |
| 3.1.1                | 18.x to 22.x |
| 3.1.0                | 18.x to 22.x |
| 3.0.0                | 18.x to 22.x |
| 2.4.0                | 16.x to 21.x |
| 2.3.6                | 16.x to 21.x |
| 2.3.5                | 16.x to 21.x |
| 2.3.4                | 16.x to 21.x |
| 2.3.3                | 16.x to 21.x |
| 2.3.2                | 16.x to 19.x |
| 2.3.1                | 16.x to 19.x |
| 2.3.0                | 16.x to 19.x |
| 2.2.1                | 16.x to 19.x |
| 2.2.0                | 16.x to 19.x |
| 2.1.4                | 16.x to 18.x |
| 2.1.3                | 16.x to 18.x |
| 2.1.2                | 16.x to 18.x |
| 2.1.1                | 16.x to 18.x |
| 2.1.0                | 16.x to 18.x |
| 2.0.1                | 16.x to 18.x |
| 2.0.0                | 16.x to 18.x |
| 1.4.0                | 13.x to 15.x |
| 1.3.0                | 8.x to 12.x  |
| 1.2.0                | 9.x 8.x 7.x  |
| 1.1.0                | 9.x 8.x 7.x  |
| 1.0.2                | 9.x 8.x 7.x  |
| 1.0.0                | 9.x 8.x 7.x  |
| 0.1.0                | 9.x 8.x 7.x  |
