import { Provider } from '@angular/core'

/**
 * Base options of `provideNgxTranslateRoutes()`. Everything else is opt-in through
 * the `withX()` features passed as the following arguments.
 */
export interface NgxTranslateRoutesConfig {
  /** Languages the app offers. Used to recognise a language in the URL and to translate routes. */
  availableLanguages?: string[]
  /** Translation key prefix for route segments (`routes.about-us`). Defaults to `'routes'`. */
  routePrefix?: string
  /** Called when route translation fails instead of logging to `console.error`. */
  onError?: (error: unknown) => void
}

export interface RouteSuffixesWithQueryParams {
  route: string
  params: string
}

export interface SeoLinksOptions {
  /** Origin of the links, e.g. `https://example.com`. Defaults to the one of the request. */
  origin?: string
  /** Query params that make a different page (`['page']`), the others are left out of the links. */
  queryParams?: string[]
}

/** The configuration the library works with once the base options and every feature are merged. */
export interface NgxTranslateRoutesResolvedConfig {
  availableLanguages: string[]
  routePrefix: string
  onError?: (error: unknown) => void
  enableTitleTranslate: boolean
  titlePrefix: string
  enableLanguageInPath: boolean
  includeDefaultLanguageInPath: boolean
  enableQueryParamsTranslate: boolean
  routeSuffixesWithQueryParams: RouteSuffixesWithQueryParams
  routesUsingStrategy: string[]
  routeTranslationStrategy?: (originalRoute: string) => string
  cacheMethod: 'localStorage' | 'cookies'
  cookieExpirationDays: number
  cookieSameSite: 'Lax' | 'Strict' | 'None'
  enableSsrRouteTranslation: boolean
  seoLinks?: SeoLinksOptions
}

/** A piece of optional behaviour for `provideNgxTranslateRoutes()`. Create one with a `withX()` function. */
export interface NgxTranslateRoutesFeature {
  kind: string
  config: Partial<NgxTranslateRoutesResolvedConfig>
  providers?: Provider[]
}

export interface RoutePath {
  originalPath: string
  translatedPath: string
}
