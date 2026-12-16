---
id: language-in-path
title: Idioma en la URL
sidebar_position: 1
---

# Idioma en la URL

Agrega el código del locale activo a cada URL: `/about` → `/es/sobreNosotros`.

## Activar

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath(),
)
```

Por defecto el idioma predeterminado **no** se incluye en el path (por lo que `/en/about` queda como `/about`). Para incluirlo siempre:

```typescript
withLanguageInPath({ includeDefault: true })
```

## Resultado

| Locale                            | URL                 |
| --------------------------------- | ------------------- |
| `en` (por defecto)                | `/about`            |
| `en` (con `includeDefault: true`) | `/en/about`         |
| `es`                              | `/es/sobreNosotros` |

## Qué segmento es un idioma

Solo se lee como idioma un primer segmento que esté en `availableLanguages`, incluidas las regiones como `pt-BR` (sin distinguir mayúsculas). Una ruta como `/me/profile` nunca se confunde con un idioma, así que lista todos los idiomas que soporta la app.

## Abrir una URL traducida directamente

Un enlace compartido o una pestaña nueva, como `/es/sobreNosotros`, se resuelve a partir de las traducciones cargadas, así que llega a la ruta correcta sin necesidad de estado guardado.

## Componente Raíz

Persiste el idioma seleccionado y recupéralo al cargar:

```typescript
@Component({/* ... */})
export class AppComponent implements OnInit {
  private readonly translate = inject(TranslateService)

  ngOnInit() {
    const guardado = localStorage.getItem('lang') ?? 'en'
    this.translate.use(guardado)
  }

  cambiarIdioma(lang: string) {
    localStorage.setItem('lang', lang)
    this.translate.use(lang)
  }
}
```

:::info Navegación con el botón Atrás
Cuando el usuario presiona Atrás en el navegador, la librería mapea automáticamente la URL traducida de vuelta al path original del router de Angular.
:::
