---
id: caching
title: Caching Strategy
sidebar_position: 5
---

# Caching Strategy

The library keeps a map of `originalPath → translatedPath` so that browser Back/Forward navigation and language changes can restore the correct Angular route.

## localStorage (default)

Nothing to configure. Data persists across tabs and browser sessions.

## Cookies

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withCookieCache({ expirationDays: 7 }), // default: 30
)
```

Useful when you need the storage to expire or when `localStorage` is unavailable (e.g. Safari ITP restrictions).

### Cookie attributes

Cookies are written with `SameSite=Lax` by default. Override it with `sameSite` if your app needs a stricter or looser policy:

```typescript
withCookieCache({ sameSite: 'Strict' }) // 'Lax' | 'Strict' | 'None'
```

The `Secure` attribute is added automatically whenever the page is served over HTTPS — there's no option for it, since it should never apply to `http:` pages.

Cookie values are URL-encoded, so a path containing `;` or `%` is stored and read back intact.

:::note SSR
On the server side the library uses Angular `TransferState` regardless of the cache you chose, so the translated path is available immediately after hydration.
:::
