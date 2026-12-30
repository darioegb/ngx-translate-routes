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

## Links

:::info
Los links tienen la URL traducida desde **v5.0.0**.
:::

Escribe tus links con la ruta original. Su `href` es la URL traducida, y se actualiza con el idioma:

```html
<a routerLink="/about">Nosotros</a>
<!-- <a href="/es/sobreNosotros">Nosotros</a> -->
```

Así los buscadores pueden seguirlos, y se pueden copiar o abrir en otra pestaña.

## Muchos idiomas

El router solo tiene tus rutas originales, sin importar cuántos idiomas haya. Lo que crece son los archivos de traducción por cargar: con el idioma en la URL solo hace falta ese, y sin él una URL traducida que se abre directamente se busca en todos. Con muchos idiomas, o si dos traducen una ruta de la misma forma, usa `withLanguageInPath({ includeDefault: true })`.

## Links a otros idiomas

:::info
`translateUrl()` está disponible desde **v4.1.0**.
:::

`translateUrl()` devuelve la URL de una ruta en otro idioma, sin cambiar el actual. Sirve para un selector de idioma con links reales:

```typescript
private readonly translateRoutes = inject(NgxTranslateRoutesService)
private readonly router = inject(Router)

urlEnEspanol = this.translateRoutes.translateUrl(this.router.url, 'es') // Promise<'/es/sobreNosotros'>
```

Conserva la query string y el fragment, y también acepta una URL ya traducida. Falla con un idioma que no está en `availableLanguages`. Si la app se sirve bajo una sub-ruta, pasa el resultado por `Location.prepareExternalUrl()` antes de usarlo como `href`.

Los hijos de un NgModule lazy solo se conocen cuando el router lo cargó. Hasta entonces, un valor de parámetro que coincide con una traducción se traduce.

## Rutas hijas

:::info
Las traducciones anidadas se usan en la URL desde **v4.1.0**.
:::

La traducción anidada se usa para el hijo de esa ruta: con estas claves, `/users/profile/1` se escribe `/usuarios/perfil/1`.

```json
{
  "routes": {
    "users": { "root": "usuarios", "profile": "perfil" }
  }
}
```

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
Cuando el usuario presiona Atrás en el navegador, el router lee la URL traducida y abre su ruta. Si esa página estaba en otro idioma, también cambia el idioma. No se guarda nada en el navegador.
:::
