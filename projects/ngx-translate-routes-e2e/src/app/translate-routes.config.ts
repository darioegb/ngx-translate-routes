import {
  NgxTranslateRoutesConfig,
  withCookieCache,
  withLanguageInPath,
  withQueryParamsTranslation,
} from 'projects/ngx-translate-routes/src/public-api'

/** Set by the tests before the app loads, so one build covers both storages. */
const useCookies = 'E2E_COOKIES' in globalThis

export const translateRoutesConfig: NgxTranslateRoutesConfig = {
  availableLanguages: ['en', 'es'],
}

export const translateRoutesFeatures = [
  withLanguageInPath({ includeDefault: true }),
  withQueryParamsTranslation(),
  ...(useCookies ? [withCookieCache()] : []),
]
