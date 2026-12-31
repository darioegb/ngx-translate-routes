import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core'
import {
  TranslateLoader,
  TranslateService,
  TranslationObject,
  provideTranslateLoader,
  provideTranslateService,
} from '@ngx-translate/core'
import { Observable, of } from 'rxjs'

export type Translations = Record<string, TranslationObject>

class StaticTranslateLoader implements TranslateLoader {
  constructor(private readonly translations: Translations) {}

  getTranslation(lang: string): Observable<TranslationObject> {
    return of(this.translations[lang] ?? {})
  }
}

/**
 * Registers a real `TranslateService` backed by in-memory translations.
 * Every language is preloaded and `defaultLang` is set as both fallback and
 * current language, mirroring the old `ngx-translate-testing` behaviour.
 */
export function provideTestTranslations(
  translations: Translations,
  defaultLang = 'en',
): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideTranslateService({
      loader: provideTranslateLoader(
        () => new StaticTranslateLoader(translations),
      ),
      fallbackLang: defaultLang,
      lang: defaultLang,
      langs: Object.keys(translations),
    }),
    provideEnvironmentInitializer(() => {
      const translate = inject(TranslateService)
      for (const [lang, value] of Object.entries(translations)) {
        translate.setTranslation(lang, value)
      }
    }),
  ])
}
