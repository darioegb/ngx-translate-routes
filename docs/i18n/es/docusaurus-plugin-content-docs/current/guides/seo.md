---
id: seo
title: Links para SEO
sidebar_position: 3
---

# Links para SEO

:::info
`withSeoLinks()` está disponible desde **v4.2.0**.
:::

`withSeoLinks()` mantiene en el `<head>` los links `canonical` y `hreflang` de la página actual, para que los buscadores conozcan su versión en cada idioma.

## Activar

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath({ includeDefault: true }),
  withSeoLinks({ origin: 'https://example.com' }),
  withSsr(),
)
```

En `/es/sobreNosotros`, la página tiene:

```html
<link rel="canonical" href="https://example.com/es/sobreNosotros" />
<link
  rel="alternate"
  hreflang="es"
  href="https://example.com/es/sobreNosotros"
/>
<link rel="alternate" hreflang="en" href="https://example.com/en/aboutUs" />
<link
  rel="alternate"
  hreflang="x-default"
  href="https://example.com/en/aboutUs"
/>
```

Se actualizan con cada navegación y cambio de idioma. `x-default` es la URL en el idioma de fallback de ngx-translate.

## Opciones

| Opción        | Por defecto              | Descripción                                                                 |
| ------------- | ------------------------ | --------------------------------------------------------------------------- |
| `origin`      | El origen de la petición | Origen de los links. Defínelo si haces prerender o estás detrás de un proxy |
| `queryParams` | `[]`                     | Query params que hacen que sea otra página. Los demás no van en los links   |

En una lista paginada, conserva el número de página y deja fuera el resto, como `utm_source`:

```typescript
withSeoLinks({ origin: 'https://example.com', queryParams: ['page'] })
```

## Qué tener en cuenta

- **Usa una URL por idioma.** Combínalo con `withLanguageInPath()`. Sin él, una ruta con la misma traducción en dos idiomas tiene la misma URL en ambos.
- **Se cargan todos los idiomas.** Los links necesitan las traducciones de rutas de todos los `availableLanguages`, así que sus archivos se piden en la primera página.
- **Usa SSR.** Con [`withSsr()`](ssr) los links van en el HTML que envía el servidor. Sin él, solo los ven los buscadores que ejecutan JavaScript.
- **Estos links son de la librería.** Un `canonical` o `hreflang` que hayas escrito en `index.html` se reemplaza.
- Una ruta con `skipTranslation` solo recibe el `canonical`, y la ruta `**` no recibe links.
