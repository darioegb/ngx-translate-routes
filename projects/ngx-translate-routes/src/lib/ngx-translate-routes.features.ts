import {
  NgxTranslateRoutesFeature,
  NgxTranslateRoutesResolvedConfig,
  SeoLinksOptions,
} from './ngx-translate-routes.interfaces'
import { NgxTranslateRoutesSeoLinksService } from './ngx-translate-routes-seo-links.service'
import { NGX_TRANSLATE_ROUTES_SEO_LINKS } from './ngx-translate-routes.token'

/**
 * Builds a feature for `provideNgxTranslateRoutes()`. The built-in `withX()` functions use it,
 * and so does the `ngx-translate-routes/ssr` entry point.
 */
export function makeNgxTranslateRoutesFeature(
  kind: string,
  config: Partial<NgxTranslateRoutesResolvedConfig> = {},
  providers: NgxTranslateRoutesFeature['providers'] = [],
): NgxTranslateRoutesFeature {
  return { kind, config, providers }
}

/** Puts the language in the URL: `/es/sobre-nosotros`. */
export function withLanguageInPath(
  options: {
    /** Also prefix the default language (`/en/about-us`). Defaults to `false`. */
    includeDefault?: boolean
  } = {},
): NgxTranslateRoutesFeature {
  return makeNgxTranslateRoutesFeature('LanguageInPath', {
    enableLanguageInPath: true,
    includeDefaultLanguageInPath: options.includeDefault ?? false,
  })
}

/** Keeps the translated URL mapping in cookies instead of `localStorage`. */
export function withCookieCache(
  options: {
    /** Defaults to `30`. */
    expirationDays?: number
    /** Defaults to `'Lax'`. */
    sameSite?: 'Lax' | 'Strict' | 'None'
  } = {},
): NgxTranslateRoutesFeature {
  const config: Partial<NgxTranslateRoutesResolvedConfig> = {
    cacheMethod: 'cookies',
  }
  if (options.expirationDays !== undefined)
    config.cookieExpirationDays = options.expirationDays
  if (options.sameSite !== undefined) config.cookieSameSite = options.sameSite

  return makeNgxTranslateRoutesFeature('CookieCache', config)
}

/** Translates query parameter names as well as the path. */
export function withQueryParamsTranslation(
  options: {
    /** Key suffix of the route that owns the params. Defaults to `'root'`. */
    routeSuffix?: string
    /** Key suffix of the params. Defaults to `'params'`. */
    paramsSuffix?: string
  } = {},
): NgxTranslateRoutesFeature {
  return makeNgxTranslateRoutesFeature('QueryParamsTranslation', {
    enableQueryParamsTranslate: true,
    routeSuffixesWithQueryParams: {
      route: options.routeSuffix ?? 'root',
      params: options.paramsSuffix ?? 'params',
    },
  })
}

/**
 * Adds the `canonical` and `hreflang` links of the current page to the `<head>`, so search
 * engines know its version in every language. It needs a URL per language, such as the ones
 * of `withLanguageInPath()`, and loads the translations of all of them.
 */
export function withSeoLinks(
  options: SeoLinksOptions = {},
): NgxTranslateRoutesFeature {
  return makeNgxTranslateRoutesFeature('SeoLinks', { seoLinks: options }, [
    {
      provide: NGX_TRANSLATE_ROUTES_SEO_LINKS,
      useClass: NgxTranslateRoutesSeoLinksService,
    },
  ])
}

/** Resolves the translation key of the given routes with your own function. */
export function withRouteTranslationStrategy(
  strategy: (originalRoute: string) => string,
  routes: string[],
): NgxTranslateRoutesFeature {
  return makeNgxTranslateRoutesFeature('RouteTranslationStrategy', {
    routeTranslationStrategy: strategy,
    routesUsingStrategy: routes,
  })
}

/** Changes where page titles are looked up (`titles.<key>` by default). Title translation is on unless you use `withoutTitleTranslation()`. */
export function withTitleTranslation(
  options: { keyPrefix?: string } = {},
): NgxTranslateRoutesFeature {
  return makeNgxTranslateRoutesFeature('TitleTranslation', {
    enableTitleTranslate: true,
    ...(options.keyPrefix !== undefined && { titlePrefix: options.keyPrefix }),
  })
}

/** Leaves the page title to Angular. */
export function withoutTitleTranslation(): NgxTranslateRoutesFeature {
  return makeNgxTranslateRoutesFeature('NoTitleTranslation', {
    enableTitleTranslate: false,
  })
}
