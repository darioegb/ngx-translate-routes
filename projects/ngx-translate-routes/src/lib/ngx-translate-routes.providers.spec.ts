import { TestBed } from '@angular/core/testing'
import { ApplicationInitStatus, PLATFORM_ID } from '@angular/core'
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
import { NgxTranslateRoutesService } from './ngx-translate-routes.service'
import { NgxTranslateRoutesTitleStrategy } from './ngx-translate-routes-title.strategy'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'
import { DEFAULT_CONFIG } from './ngx-translate-routes.constants'

function resolve(...args: Parameters<typeof provideNgxTranslateRoutes>) {
  TestBed.configureTestingModule({
    providers: [provideNgxTranslateRoutes(...args)],
  })
  return TestBed.inject(NGX_TRANSLATE_ROUTES_CONFIG)
}

describe('provideNgxTranslateRoutes', () => {
  it('should throw, naming the replacement, for options removed in v4', () => {
    expect(() =>
      provideNgxTranslateRoutes({ enableLanguageInPath: true } as never),
    ).toThrow(/enableLanguageInPath.*withLanguageInPath\(\)/)
    expect(() =>
      provideNgxTranslateRoutes({ onLanguageChange: () => {} } as never),
    ).toThrow(/languageChange\$/)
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
      withCookieCache({ expirationDays: 7, sameSite: 'Strict' }),
      withQueryParamsTranslation({ routeSuffix: 'r', paramsSuffix: 'p' }),
      withRouteTranslationStrategy(strategy, ['users']),
      withTitleTranslation({ keyPrefix: 'pageTitles' }),
    )

    expect(config).toMatchObject({
      enableLanguageInPath: true,
      includeDefaultLanguageInPath: true,
      cacheMethod: 'cookies',
      cookieExpirationDays: 7,
      cookieSameSite: 'Strict',
      enableQueryParamsTranslate: true,
      routeSuffixesWithQueryParams: { route: 'r', params: 'p' },
      routeTranslationStrategy: strategy,
      routesUsingStrategy: ['users'],
      titlePrefix: 'pageTitles',
    })
  })

  it('should keep the defaults a feature does not set', () => {
    const config = resolve(undefined, withCookieCache())

    expect(config.cookieExpirationDays).toBe(
      DEFAULT_CONFIG.cookieExpirationDays,
    )
    expect(config.cookieSameSite).toBe(DEFAULT_CONFIG.cookieSameSite)
    expect(config.enableLanguageInPath).toBe(false)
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

  it('should call initForBrowser() on the browser platform', async () => {
    const initForBrowserSpy = vi.fn().mockResolvedValue(undefined)
    TestBed.configureTestingModule({
      providers: [
        provideNgxTranslateRoutes(),
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: NgxTranslateRoutesService,
          useValue: { initForBrowser: initForBrowserSpy, initForSsr: vi.fn() },
        },
      ],
    })

    await TestBed.inject(ApplicationInitStatus).donePromise

    expect(initForBrowserSpy).toHaveBeenCalled()
  })

  it('should call initForSsr() then init() on the server platform', async () => {
    const initSpy = vi.fn()
    const initForSsrSpy = vi.fn().mockResolvedValue(undefined)
    TestBed.configureTestingModule({
      providers: [
        provideNgxTranslateRoutes(),
        { provide: PLATFORM_ID, useValue: 'server' },
        {
          provide: NgxTranslateRoutesService,
          useValue: { init: initSpy, initForSsr: initForSsrSpy },
        },
      ],
    })

    await TestBed.inject(ApplicationInitStatus).donePromise

    expect(initForSsrSpy).toHaveBeenCalled()
    expect(initSpy).toHaveBeenCalled()
  })
})
