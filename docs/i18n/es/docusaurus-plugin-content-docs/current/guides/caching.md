---
id: caching
title: Estrategia de Caché
sidebar_position: 5
---

# Estrategia de Caché

La librería mantiene un mapa de `pathOriginal → pathTraducido` para que la navegación con Atrás/Adelante del navegador y los cambios de idioma puedan restaurar la ruta correcta de Angular.

## localStorage (por defecto)

No hay nada que configurar. Los datos persisten entre pestañas y sesiones del navegador.

## Cookies

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withCookieCache({ expirationDays: 7 }), // por defecto: 30
)
```

Útil cuando necesitas que el almacenamiento expire o cuando `localStorage` no está disponible (p.ej. restricciones de Safari ITP).

### Atributos de la cookie

Las cookies se escriben con `SameSite=Lax` por defecto. Cámbialo con `sameSite` si tu app necesita una política más estricta o más laxa:

```typescript
withCookieCache({ sameSite: 'Strict' }) // 'Lax' | 'Strict' | 'None'
```

El atributo `Secure` se agrega automáticamente cuando la página se sirve sobre HTTPS — no hay una opción para esto, ya que nunca debería aplicarse a páginas `http:`.

Los valores de la cookie se codifican como URL, así que un path con `;` o `%` se guarda y se lee sin alterarse.

:::note SSR
En el servidor, la librería usa `TransferState` de Angular independientemente de la caché que elijas, para que el path traducido esté disponible inmediatamente tras la hidratación.
:::
