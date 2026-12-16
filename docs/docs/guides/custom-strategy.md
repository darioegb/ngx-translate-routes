---
id: custom-strategy
title: Custom Translation Strategy
sidebar_position: 4
---

# Custom Translation Strategy

Override the default translation logic for specific routes.

## Use Case

Useful when certain route segments shouldn't be looked up in the translation file — for example, segments derived from API data or that follow a fixed pattern.

## Setup

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withRouteTranslationStrategy(
    (originalRoute: string) => {
      // Return the translated string for the route segment
      return myCustomDictionary[originalRoute] ?? originalRoute
    },
    ['dashboard', 'admin'],
  ),
)
```

The second argument is the list of route path segments where the custom function is invoked instead of the translation file lookup.

## Example — API-driven labels

```typescript
const routeLabels: Record<string, string> = {
  dashboard: 'panel',
  settings: 'configuracion',
}

provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withRouteTranslationStrategy(
    (route) => routeLabels[route] ?? route,
    Object.keys(routeLabels),
  ),
)
```

:::tip
Segments **not** in that list continue to use the standard translation file lookup.
:::
