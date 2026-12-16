import { NgxTranslateRoutesResolvedConfig } from './ngx-translate-routes.interfaces'

export const lastRouteKey = 'lastLocationPath'
export const millisecondsInADay = 24 * 60 * 60 * 1000

export const DEFAULT_CONFIG: NgxTranslateRoutesResolvedConfig = {
  availableLanguages: ['en'],
  routePrefix: 'routes',
  enableTitleTranslate: true,
  titlePrefix: 'titles',
  enableLanguageInPath: false,
  includeDefaultLanguageInPath: false,
  enableQueryParamsTranslate: false,
  routeSuffixesWithQueryParams: { route: 'root', params: 'params' },
  routesUsingStrategy: [],
  cacheMethod: 'localStorage',
  cookieExpirationDays: 30,
  cookieSameSite: 'Lax',
  enableSsrRouteTranslation: false,
}
