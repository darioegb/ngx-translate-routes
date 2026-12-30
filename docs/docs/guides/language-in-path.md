---
id: language-in-path
title: Language in Path
sidebar_position: 1
---

# Language in Path

Prepend the active locale code to every URL: `/about` → `/es/sobreNosotros`.

## Enable

```typescript
provideNgxTranslateRoutes(
  { availableLanguages: ['en', 'es'] },
  withLanguageInPath(),
)
```

By default the default language is **not** included in the path (so `/en/about` stays as `/about`). To always include it:

```typescript
withLanguageInPath({ includeDefault: true })
```

## Result

| Locale                             | URL                 |
| ---------------------------------- | ------------------- |
| `en` (default)                     | `/about`            |
| `en` (with `includeDefault: true`) | `/en/about`         |
| `es`                               | `/es/sobreNosotros` |

## Which segment is a language

Only a first segment that is listed in `availableLanguages` is read as a language, including regions such as `pt-BR` (matched without regard to case). A route like `/me/profile` is never mistaken for a language, so list every language the app supports.

## Opening a translated URL directly

A shared link or a new tab, such as `/es/sobreNosotros`, is resolved from the loaded translations, so it lands on the right route without any stored state.

## Links to other languages

:::info
`translateUrl()` is available since **v4.1.0**.
:::

`translateUrl()` gives the URL of a route in another language, without changing the current one. Use it for a language selector made of real links:

```typescript
private readonly translateRoutes = inject(NgxTranslateRoutesService)
private readonly router = inject(Router)

spanishUrl = this.translateRoutes.translateUrl(this.router.url, 'es') // Promise<'/es/sobreNosotros'>
```

It keeps the query string and the fragment, and also accepts a URL that is already translated. It rejects for a language that is not in `availableLanguages`. In an app served under a sub-path, pass the result through `Location.prepareExternalUrl()` before using it as an `href`.

The children of a lazy route are only known for the current page. For other lazy URLs, a param value that matches a translation key is translated.

## Child routes

:::info
Nested translations are used in the URL since **v4.1.0**.
:::

A nested translation is used for the child of that route: with the keys below, `/users/profile/1` is written as `/usuarios/perfil/1`.

```json
{
  "routes": {
    "users": { "root": "usuarios", "profile": "perfil" }
  }
}
```

## App Component

Persist the selected language to storage and restore it on load:

```typescript
@Component({/* ... */})
export class AppComponent implements OnInit {
  private readonly translate = inject(TranslateService)

  ngOnInit() {
    const saved = localStorage.getItem('lang') ?? 'en'
    this.translate.use(saved)
  }

  switchLanguage(lang: string) {
    localStorage.setItem('lang', lang)
    this.translate.use(lang)
  }
}
```

:::info Back navigation
When the user presses the browser Back button, the library automatically maps the translated URL back to the Angular router's original path.
:::
