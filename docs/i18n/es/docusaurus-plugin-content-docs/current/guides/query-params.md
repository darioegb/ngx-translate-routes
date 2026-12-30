---
id: query-params
title: Traducción de Query Params
sidebar_position: 3
---

# Traducción de Parámetros de Consulta

Traduce los **nombres** (claves) de los query parameters, no sus valores.

## Activar

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withQueryParamsTranslation(),
)
```

Solo se activa cuando el idioma actual es diferente al idioma por defecto. En tu código los nombres son siempre los originales: `ActivatedRoute.queryParams` tiene `query` para `/buscar?consulta=angular`.

## Estructura del Archivo de Traducción

Bajo cada ruta, el path va en la clave `root` y los nombres de los parámetros en la clave `params` (ambas configurables, mira [Sufijos Personalizados](#sufijos-personalizados)):

```json title="en.json"
{
  "routes": {
    "search": {
      "root": "search",
      "params": {
        "query": "query",
        "page": "page"
      }
    }
  }
}
```

```json title="es.json"
{
  "routes": {
    "search": {
      "root": "buscar",
      "params": {
        "query": "consulta",
        "page": "pagina"
      }
    }
  }
}
```

## Resultado

| Idioma | URL                                 |
| ------ | ----------------------------------- |
| `en`   | `/search?query=angular&page=1`      |
| `es`   | `/buscar?consulta=angular&pagina=1` |

## Sufijos Personalizados

```typescript
withQueryParamsTranslation({
  routeSuffix: 'path', // por defecto: 'root'
  paramsSuffix: 'query', // por defecto: 'params'
})
```
