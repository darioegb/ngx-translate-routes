/*
 * Public API Surface of ngx-translate-routes
 */

export { provideNgxTranslateRoutes } from './lib/ngx-translate-routes.providers'
export {
  makeNgxTranslateRoutesFeature,
  withCookieCache,
  withLanguageInPath,
  withQueryParamsTranslation,
  withRouteTranslationStrategy,
  withSeoLinks,
  withTitleTranslation,
  withoutTitleTranslation,
} from './lib/ngx-translate-routes.features'
export type {
  NgxTranslateRoutesConfig,
  NgxTranslateRoutesFeature,
  NgxTranslateRoutesResolvedConfig,
  SeoLinksOptions,
} from './lib/ngx-translate-routes.interfaces'
export { NgxTranslateRoutesService } from './lib/ngx-translate-routes.service'
