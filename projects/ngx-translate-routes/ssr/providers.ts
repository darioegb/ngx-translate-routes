import {
  makeNgxTranslateRoutesFeature,
  NgxTranslateRoutesFeature,
} from 'ngx-translate-routes'

/**
 * Translates routes on the server too, so a translated URL renders on the first request.
 *
 * ```ts
 * provideNgxTranslateRoutes({ availableLanguages: ['en', 'es'] }, withSsr())
 * ```
 */
export function withSsr(): NgxTranslateRoutesFeature {
  return makeNgxTranslateRoutesFeature('Ssr', {
    enableSsrRouteTranslation: true,
  })
}
