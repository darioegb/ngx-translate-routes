import { TestBed } from '@angular/core/testing'
import { TitleStrategy } from '@angular/router'
import { provideNgxTranslateRoutes } from './ngx-translate-routes.providers'
import {
  withCookieCache,
  withLanguageInPath,
  withoutTitleTranslation,
  withQueryParamsTranslation,
  withRouteTranslationStrategy,
  withTitleTranslation,
} from './ngx-translate-routes.features'
import { NgxTranslateRoutesTitleStrategy } from './ngx-translate-routes-title.strategy'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'
import { provideTestTranslations } from '../test/test-helpers'
import { DEFAULT_CONFIG } from './ngx-translate-routes.constants'

function resolve(...args: Parameters<typeof provideNgxTranslateRoutes>) {
  TestBed.configureTestingModule({
    providers: [
      provideTestTranslations({}),
      provideNgxTranslateRoutes(...args),
    ],
  })
  return TestBed.inject(NGX_TRANSLATE_ROUTES_CONFIG)
}

describe('provideNgxTranslateRoutes', () => {
  it('should throw, naming the replacement, for removed options', () => {
    expect(() =>
      provideNgxTranslateRoutes({ enableLanguageInPath: true } as never),
    ).toThrow(/enableLanguageInPath.*withLanguageInPath\(\)/)
    expect(() =>
      provideNgxTranslateRoutes({ onLanguageChange: () => {} } as never),
    ).toThrow(/languageChange\$/)
    expect(() =>
      provideNgxTranslateRoutes({ cacheMethod: 'cookies' } as never),
    ).toThrow(/no longer stored/)
  })

  it('should merge the base config with the defaults', () => {
    const config = resolve({ availableLanguages: ['en', 'es'] })

    expect(config).toEqual({
      ...DEFAULT_CONFIG,
      availableLanguages: ['en', 'es'],
    })
  })

  it('should apply every feature on top of the config', () => {
    const strategy = (route: string) => `custom.${route}`
    const config = resolve(
      undefined,
      withLanguageInPath({ includeDefault: true }),
      withQueryParamsTranslation({ routeSuffix: 'r', paramsSuffix: 'p' }),
      withRouteTranslationStrategy(strategy, ['users']),
      withTitleTranslation({ keyPrefix: 'pageTitles' }),
    )

    expect(config).toMatchObject({
      enableLanguageInPath: true,
      includeDefaultLanguageInPath: true,
      enableQueryParamsTranslate: true,
      routeSuffixesWithQueryParams: { route: 'r', params: 'p' },
      routeTranslationStrategy: strategy,
      routesUsingStrategy: ['users'],
      titlePrefix: 'pageTitles',
    })
  })

  it('should keep the defaults a feature does not set', () => {
    const config = resolve(undefined, withLanguageInPath())

    expect(config.includeDefaultLanguageInPath).toBe(false)
    expect(config.enableQueryParamsTranslate).toBe(false)
  })

  it('should still accept the deprecated withCookieCache(), with no effect', () => {
    const config = resolve(
      undefined,
      withCookieCache({ expirationDays: 7, sameSite: 'Strict' }),
    )

    expect(config).toEqual(DEFAULT_CONFIG)
  })

  it("should translate titles by default through Angular's TitleStrategy", () => {
    resolve()

    expect(TestBed.inject(TitleStrategy)).toBeInstanceOf(
      NgxTranslateRoutesTitleStrategy,
    )
  })

  it('should leave the title to Angular with withoutTitleTranslation()', () => {
    const config = resolve(undefined, withoutTitleTranslation())

    expect(config.enableTitleTranslate).toBe(false)
    expect(TestBed.inject(TitleStrategy)).not.toBeInstanceOf(
      NgxTranslateRoutesTitleStrategy,
    )
  })
})
