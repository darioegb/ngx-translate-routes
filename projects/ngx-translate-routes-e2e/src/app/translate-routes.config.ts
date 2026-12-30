import {
  NgxTranslateRoutesConfig,
  withLanguageInPath,
  withQueryParamsTranslation,
  withSeoLinks,
} from 'projects/ngx-translate-routes/src/public-api'

export const translateRoutesConfig: NgxTranslateRoutesConfig = {
  availableLanguages: ['en', 'es'],
}

export const translateRoutesFeatures = [
  withLanguageInPath({ includeDefault: true }),
  withQueryParamsTranslation(),
  withSeoLinks({ queryParams: ['page'] }),
]
