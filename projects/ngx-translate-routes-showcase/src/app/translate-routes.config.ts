import { NgxTranslateRoutesConfig } from 'projects/ngx-translate-routes/src/public-api'

/** Options shared by the SSR and client-only builds of the showcase. */
export const translateRoutesConfig: NgxTranslateRoutesConfig = {
  enableLanguageInPath: true,
  includeDefaultLanguageInPath: true,
  availableLanguages: ['en', 'es'],
}
