import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  PLATFORM_ID,
  Provider,
  provideAppInitializer,
} from '@angular/core'
import { TitleStrategy } from '@angular/router'
import { isPlatformBrowser, isPlatformServer } from '@angular/common'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'
import {
  NgxTranslateRoutesConfig,
  NgxTranslateRoutesFeature,
  NgxTranslateRoutesResolvedConfig,
} from './ngx-translate-routes.interfaces'
import { NgxTranslateRoutesService } from './ngx-translate-routes.service'
import { NgxTranslateRoutesTitleStrategy } from './ngx-translate-routes-title.strategy'
import { DEFAULT_CONFIG } from './ngx-translate-routes.constants'

/** v3 options and the `withX()` feature that replaced them. */
const MOVED_OPTIONS: Record<string, string> = {
  enableTitleTranslate: 'withoutTitleTranslation()',
  titlePrefix: 'withTitleTranslation({ keyPrefix })',
  enableRouteTranslate: 'nothing: route translation is always on',
  enableLanguageInPath: 'withLanguageInPath()',
  includeDefaultLanguageInPath: 'withLanguageInPath({ includeDefault: true })',
  enableQueryParamsTranslate: 'withQueryParamsTranslation()',
  routeSuffixesWithQueryParams:
    'withQueryParamsTranslation({ routeSuffix, paramsSuffix })',
  routesUsingStrategy: 'withRouteTranslationStrategy(strategy, routes)',
  routeTranslationStrategy: 'withRouteTranslationStrategy(strategy, routes)',
  cacheMethod: 'withCookieCache()',
  cookieExpirationDays: 'withCookieCache({ expirationDays })',
  cookieSameSite: 'withCookieCache({ sameSite })',
  enableSsrRouteTranslation: "withSsr() from 'ngx-translate-routes/ssr'",
  onLanguageChange: 'NgxTranslateRoutesService.languageChange$',
}

/** An option passed as `undefined` means "not set", it must not wipe out the default. */
function definedOnly<T extends object>(value: T | undefined): Partial<T> {
  return Object.fromEntries(
    Object.entries(value ?? {}).filter(([, v]) => v !== undefined),
  ) as Partial<T>
}

function assertNoRemovedOptions(config: object | undefined): void {
  const removed = Object.keys(config ?? {}).filter(
    (key) => key in MOVED_OPTIONS,
  )
  if (!removed.length) return

  throw new Error(
    '[ngx-translate-routes] These options were removed in v4: ' +
      removed.map((key) => `\`${key}\` (use ${MOVED_OPTIONS[key]})`).join(', '),
  )
}

/**
 * Registers ngx-translate-routes. Optional behaviour is added with `withX()` features:
 *
 * ```ts
 * provideNgxTranslateRoutes(
 *   { availableLanguages: ['en', 'es'] },
 *   withLanguageInPath({ includeDefault: true }),
 *   withCookieCache(),
 * )
 * ```
 */
export function provideNgxTranslateRoutes(
  config?: NgxTranslateRoutesConfig,
  ...features: NgxTranslateRoutesFeature[]
): EnvironmentProviders {
  assertNoRemovedOptions(config)

  const resolved: NgxTranslateRoutesResolvedConfig = {
    ...DEFAULT_CONFIG,
    ...definedOnly(config),
    ...Object.assign(
      {},
      ...features.map((feature) => definedOnly(feature.config)),
    ),
  }

  const providers: Array<Provider | EnvironmentProviders> = [
    { provide: NGX_TRANSLATE_ROUTES_CONFIG, useValue: resolved },
    ...features.flatMap((feature) => feature.providers ?? []),
    provideAppInitializer(async () => {
      const platformId = inject(PLATFORM_ID)
      const service = inject(NgxTranslateRoutesService)

      if (isPlatformBrowser(platformId)) {
        await service.initForBrowser()
      } else if (isPlatformServer(platformId)) {
        await service.initForSsr()
        service.init()
      }
    }),
  ]

  if (resolved.enableTitleTranslate) {
    providers.push(NgxTranslateRoutesTitleStrategy, {
      provide: TitleStrategy,
      useExisting: NgxTranslateRoutesTitleStrategy,
    })
  }

  return makeEnvironmentProviders(providers)
}
