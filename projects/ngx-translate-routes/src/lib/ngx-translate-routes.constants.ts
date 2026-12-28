import { NgxTranslateRoutesResolvedConfig } from './ngx-translate-routes.interfaces'

export const lastRouteKey = 'lastLocationPath'
export const millisecondsInADay = 24 * 60 * 60 * 1000
/** Translated URLs remembered for back/forward and reload. */
export const maxStoredRoutes = 200
/** Browsers allow about 4096 bytes per cookie, name and attributes included. */
export const maxCookieValueLength = 3800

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
