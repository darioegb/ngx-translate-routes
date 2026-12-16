import {
  NgxTranslateRoutesConfig,
  withLanguageInPath,
} from 'projects/ngx-translate-routes/src/public-api'

/** Options shared by the SSR and client-only builds of the showcase. */
export const translateRoutesConfig: NgxTranslateRoutesConfig = {
  availableLanguages: ['en', 'es'],
}

export const translateRoutesFeatures = [
  withLanguageInPath({ includeDefault: true }),
]
