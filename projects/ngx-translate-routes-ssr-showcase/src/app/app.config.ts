import { ApplicationConfig } from '@angular/core'
import { provideRouter } from '@angular/router'

import {
  provideClientHydration,
  withNoIncrementalHydration,
} from '@angular/platform-browser'
import { provideHttpClient, withFetch } from '@angular/common/http'
import { provideTranslateService } from '@ngx-translate/core'
import { provideNgxTranslateRoutesSsr } from 'projects/ngx-translate-routes/ssr/public-api'
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader'

import { routes } from './app.routes'

// Relative prefix so i18n loads under the docs sub-path (/ngx-translate-routes/demo/).
export const translateProviders = provideTranslateService({
  fallbackLang: 'en',
  loader: provideTranslateHttpLoader({
    prefix: './assets/i18n/',
    suffix: '.json',
  }),
})

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withFetch()),
    provideRouter(routes),
    provideClientHydration(withNoIncrementalHydration()),
    translateProviders,
    provideNgxTranslateRoutesSsr({
      enableLanguageInPath: true,
      includeDefaultLanguageInPath: true,
      availableLanguages: ['en', 'es'],
    }),
  ],
}
