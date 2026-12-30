---
id: query-params
title: Query Params Translation
sidebar_position: 3
---

# Query Parameter Translation

Translate the **names** (keys) of query parameters, not their values.

## Enable

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withQueryParamsTranslation(),
)
```

Only active when the current language differs from the default language. In your code the names are always the original ones: `ActivatedRoute.queryParams` has `query` for `/buscar?consulta=angular`.

## Translation File Structure

Under each route, the path goes in a `root` key and the parameter names in a `params` key (both configurable, see [Custom Suffixes](#custom-suffixes)):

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

## Result

| Language | URL                                 |
| -------- | ----------------------------------- |
| `en`     | `/search?query=angular&page=1`      |
| `es`     | `/buscar?consulta=angular&pagina=1` |

## Custom Suffixes

```typescript
withQueryParamsTranslation({
  routeSuffix: 'path', // default: 'root'
  paramsSuffix: 'query', // default: 'params'
})
```
