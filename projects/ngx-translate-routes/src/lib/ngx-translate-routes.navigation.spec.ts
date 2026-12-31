import { Location } from '@angular/common'
import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing'
import {
  ApplicationInitStatus,
  Component,
  provideZonelessChangeDetection,
} from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { NavigationEnd, Router, Routes, provideRouter } from '@angular/router'
import {
  TranslateLoader,
  TranslateService,
  TranslationObject,
  provideTranslateLoader,
  provideTranslateService,
} from '@ngx-translate/core'
import { delay, firstValueFrom, of } from 'rxjs'
import { provideTestTranslations } from '../test/test-helpers'
import { lastRouteKey, maxStoredRoutes } from './ngx-translate-routes.constants'
import {
  withCookieCache,
  withLanguageInPath,
  withQueryParamsTranslation,
} from './ngx-translate-routes.features'
import { NgxTranslateRoutesHelperService } from './ngx-translate-routes-helper.service'
import { NgxTranslateRoutesFeature } from './ngx-translate-routes.interfaces'
import { provideNgxTranslateRoutes } from './ngx-translate-routes.providers'
import { NgxTranslateRoutesService } from './ngx-translate-routes.service'
import { NgxTranslateRoutesStateService } from './ngx-translate-routes-state.service'

@Component({ template: '' })
class PageComponent {}

const TRANSLATIONS = {
  en: { routes: { about: 'about-us', shop: { root: 'shop', cart: 'basket' } } },
  fr: { routes: { shop: { root: 'shop', cart: 'panier' } } },
  es: {
    routes: {
      about: 'sobre',
      users: 'usuarios',
      edit: 'editar',
      members: { root: 'miembros', profile: 'perfil' },
      team: 'compañía',
      store: { root: 'tienda', cart: 'carrito' },
      search: { root: 'buscar', params: { term: 'termino' } },
    },
  },
}

// Real router and location: these bugs live in what the library hands to them.
describe('navigation with the real router', () => {
  let router: Router
  let location: Location

  const settle = () => new Promise((resolve) => setTimeout(resolve, 20))
  const setup = async (
    lang = 'es',
    ...features: NgxTranslateRoutesFeature[]
  ) => {
    const routes: Routes = [
      '',
      'about',
      'team',
      'team/:id',
      'users',
      'users/:id',
      'users/:id/edit',
      'store/cart',
      'store/:id',
      'search',
    ].map((path) => ({ path, component: PageComponent }))

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideTestTranslations(TRANSLATIONS, 'en'),
        provideNgxTranslateRoutes(
          { availableLanguages: ['en', 'fr', 'es'] },
          ...features,
        ),
      ],
    })
    router = TestBed.inject(Router)
    location = TestBed.inject(Location)
    // What bootstrapping does: wait for the initializers, then navigate and listen to back/forward.
    await TestBed.inject(ApplicationInitStatus).donePromise
    router.initialNavigation()
    await firstValueFrom(TestBed.inject(TranslateService).use(lang))
    await settle()
  }
  const go = async (url: string, state?: Record<string, unknown>) => {
    await router.navigateByUrl(url, { state })
    await settle()
  }

  const clearStorage = () => {
    localStorage.clear()
    document.cookie = `${lastRouteKey}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/`
  }
  beforeEach(clearStorage)
  afterEach(clearStorage)

  describe('translated URLs with params', () => {
    const cases = [
      ['/usuarios/42', 'users/42', 'es'],
      ['/usuarios/42/editar', 'users/42/edit', 'es'],
      ['/usuarios/42?tab=1#top', 'users/42', 'es'],
      ['/tienda/42', 'store/42', 'es'],
      ['/tienda/carrito', 'store/cart', 'es'],
      // The value of a param can read like a translation.
      ['/usuarios/sobre', 'users/sobre', 'es'],
      ['/usuarios/sobre/editar', 'users/sobre/edit', 'es'],
      ['/tienda/sobre', 'store/sobre', 'es'],
      ['/tienda/carrito/7/editar', 'store/cart/7/edit', 'es'],
      ['/es/usuarios/42', 'users/42', 'es'],
      ['/compa%C3%B1%C3%ADa', 'team', 'es'],
      ['/usuarios/42/compa%C3%B1%C3%ADa', 'users/42/team', 'es'],
      // The value of a param is not decoded, nor is a malformed one a failure.
      ['/usuarios/a%2Fb', 'users/a%2Fb', 'es'],
      ['/usuarios/jos%C3%A9', 'users/jos%C3%A9', 'es'],
      ['/usuarios/100%', 'users/100%', 'es'],
      // Both `en` and `fr` have a `shop`, the second segment tells them apart.
      ['/shop/panier', 'shop/cart', 'fr'],
      ['/shop/42', 'shop/42', 'en'],
    ]
    for (const [url, originalPath, language] of cases) {
      it(`resolves ${url}`, async () => {
        await setup()
        const helper = TestBed.inject(NgxTranslateRoutesHelperService)

        expect(await helper.resolveDirectUrl(url)).toEqual({
          originalPath,
          language,
        })
      })
    }

    it('opens the page of a translated URL with accents', async () => {
      TestBed.configureTestingModule({
        providers: [
          {
            provide: MOCK_PLATFORM_LOCATION_CONFIG,
            useValue: { startUrl: 'http://localhost/compa%C3%B1%C3%ADa/42' },
          },
        ],
      })
      await setup()

      expect(router.url).toBe('/team/42')
      expect(location.path()).toBe('/compa%C3%B1%C3%ADa/42')
    })

    it('registers a route with accents the way the router matches it', async () => {
      await setup()
      const service = TestBed.inject(NgxTranslateRoutesService)

      await service['registerRoute']('/compa%C3%B1%C3%ADa', 'team')
      expect(router.config[0].path).toBe('compañía')

      await service['registerRoute']('/compa%C3%B1%C3%ADa/42', 'team/42')
      expect(router.config[0].path).toBe('compañía/:id')
    })

    it('registers the param route the server has to render', async () => {
      await setup()
      const service = TestBed.inject(NgxTranslateRoutesService)
      const register = (translated: string, original: string) =>
        service['registerRoute'](translated, original)

      await register('/usuarios/42', 'users/42')
      expect(router.config[0].path).toBe('usuarios/:id')

      await register('/es/usuarios/42/editar', 'users/42/edit')
      expect(router.config[0].path).toBe('es/usuarios/:id/editar')

      await router.navigateByUrl('/usuarios/42')
      expect(router.routerState.snapshot.root.firstChild?.params).toEqual({
        id: '42',
      })
    })
  })

  describe('nested translation keys', () => {
    const routes = [
      { path: 'members/profile/:id', component: PageComponent },
      { path: 'profile', component: PageComponent },
    ]

    it('are written in the URL and read back', async () => {
      await setup()
      router.resetConfig(routes)
      await go('/members/profile/1')
      const helper = TestBed.inject(NgxTranslateRoutesHelperService)

      expect(location.path()).toBe('/miembros/perfil/1')
      expect(await helper.resolveDirectUrl(location.path())).toEqual({
        originalPath: 'members/profile/1',
        language: 'es',
      })
    })

    it('only apply under their parent', async () => {
      await setup()
      router.resetConfig(routes)
      await go('/profile')

      expect(location.path()).toBe('/profile')
    })
  })

  describe('translateUrl()', () => {
    const translateUrl = (url: string, lang: string) =>
      TestBed.inject(NgxTranslateRoutesService).translateUrl(url, lang)

    it('translates a route without changing anything', async () => {
      await setup()
      await go('/about')

      expect(await translateUrl('/about?a=1#top', 'en')).toBe(
        '/about-us?a=1#top',
      )
      expect(await translateUrl('/users/about/edit', 'es')).toBe(
        '/usuarios/about/editar',
      )
      expect(await translateUrl('/team/42', 'es')).toBe(
        '/compa%C3%B1%C3%ADa/42',
      )
      expect(location.path()).toBe('/sobre')
      expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('es')
    })

    it('accepts a URL that is already translated', async () => {
      await setup()

      expect(await translateUrl('/es/sobre?a=1', 'en')).toBe('/about-us?a=1')
    })

    it('gives what navigating writes, lazy routes included', async () => {
      await setup()
      router.resetConfig([
        {
          path: 'users',
          loadChildren: async () => [
            { path: ':id/edit', component: PageComponent },
          ],
        },
      ])
      await go('/users/about/edit')

      expect(await translateUrl(router.url, 'es')).toBe(location.path())
    })

    it('leaves a route that skips translation as it is', async () => {
      await setup()
      router.resetConfig([
        {
          path: 'about',
          component: PageComponent,
          data: { skipTranslation: true },
        },
        { path: '', component: PageComponent },
      ])

      expect(await translateUrl('/about?a=1', 'es')).toBe('/about?a=1')
    })

    it('rejects a language the app does not have', async () => {
      await setup()

      await expect(translateUrl('/about', 'de')).rejects.toThrow('"de"')
    })
  })

  describe('the original URL', () => {
    const service = () => TestBed.inject(NgxTranslateRoutesService)
    const cases = [
      ['/es/sobre?a=1#top', '/about?a=1#top'],
      ['/sobre', '/about'],
      ['/about-us', '/about'],
      ['/about', '/about'],
      ['/es/about', '/about'],
      ['/es', '/'],
      ['/', '/'],
      ['/compa%C3%B1%C3%ADa/42', '/team/42'],
      ['/tienda/carrito', '/store/cart'],
      ['/es/usuarios/42/editar', '/users/42/edit'],
      // The value of a param can read like a translation.
      ['/es/usuarios/sobre/editar', '/users/sobre/edit'],
      ['/users/sobre', '/users/sobre'],
      ['/nothing/here', '/nothing/here'],
    ]
    for (const [url, original] of cases) {
      it(`of ${url} is ${original}`, async () => {
        await setup()

        expect(service().getOriginalUrl(url)).toBe(original)
      })
    }

    it('has the original names of the query params', async () => {
      await setup('es', withQueryParamsTranslation())
      const original = (url: string) => service().getOriginalUrl(url)

      expect(original('/es/buscar?termino=a&page=2')).toBe(
        '/search?term=a&page=2',
      )
      // What `router.url` is after opening the one above.
      expect(original('/search?termino=a')).toBe('/search?term=a')
      expect(original('/search?term=a')).toBe('/search?term=a')
      expect(original('/es/sobre?termino=a')).toBe('/about?termino=a')
    })

    it('of the current page is in a signal', async () => {
      await setup('es', withLanguageInPath())
      expect(service().originalUrl()).toBe('/')

      await go('/users/42?a=1')
      expect(location.path()).toBe('/es/usuarios/42?a=1')
      expect(service().originalUrl()).toBe('/users/42?a=1')

      await firstValueFrom(TestBed.inject(TranslateService).use('en'))
      await settle()
      expect(service().originalUrl()).toBe('/users/42?a=1')
    })

    it('is known when the navigation ends', async () => {
      await setup()
      const seen: string[] = []
      router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) seen.push(service().originalUrl())
      })
      await go('/about')

      expect(seen).toEqual(['/about'])
    })
  })

  describe('query params without a translation', () => {
    it('keep their names', async () => {
      await setup('es', withQueryParamsTranslation())
      router.resetConfig([{ path: 'about', component: PageComponent }])
      await go('/about?page=2&utm_source=mail')

      expect(location.path()).toBe('/sobre?page=2&utm_source=mail')
    })
  })

  describe('a failure while handling a language change', () => {
    it('is reported instead of being left unhandled', async () => {
      await setup()
      await go('/about')
      const failure = new Error('boom')
      const service = TestBed.inject(NgxTranslateRoutesService)
      vi.spyOn(
        service,
        'checkConfigValueAndMakeTranslations',
      ).mockRejectedValue(failure)
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

      await firstValueFrom(TestBed.inject(TranslateService).use('en'))
      await settle()

      expect(log).toHaveBeenCalledWith(
        'Error handling the language change:',
        failure,
      )
      log.mockRestore()
    })
  })

  describe('param values', () => {
    const cases = [
      ['/users/about', '/usuarios/about'],
      ['/users/about/edit', '/usuarios/about/editar'],
      ['/store/about', '/tienda/about'],
    ]
    for (const [url, translated] of cases) {
      it(`are not translated in ${url}`, async () => {
        await setup()
        await go(url)

        expect(location.path()).toBe(translated)
      })
    }

    it('are not translated in a lazy or nested route', async () => {
      await setup()
      router.resetConfig([
        {
          path: 'users',
          loadChildren: async () => [
            {
              path: '',
              children: [{ path: ':id/edit', component: PageComponent }],
            },
          ],
        },
      ])
      await go('/users/about/edit')

      expect(location.path()).toBe('/usuarios/about/editar')
    })
  })

  describe('fragment', () => {
    it('is kept when the URL is translated', async () => {
      await setup()
      await go('/about?a=1#team')

      expect(location.path(true)).toBe('/sobre?a=1#team')
    })

    it('is kept when the language changes', async () => {
      await setup()
      await go('/about#team')
      await firstValueFrom(TestBed.inject(TranslateService).use('en'))
      await settle()

      expect(location.path(true)).toBe('/about-us#team')
    })

    it('is kept when going back', async () => {
      await setup()
      await go('/about#team')
      await go('/users')
      location.back()
      await settle()

      expect(router.url).toBe('/about#team')
      expect(location.path(true)).toBe('/sobre#team')
    })
  })

  describe('history state', () => {
    it('survives the translation of the URL', async () => {
      await setup()
      await go('/users/42', { from: 'list' })

      expect(location.path()).toBe('/usuarios/42')
      expect(location.getState()).toEqual(
        expect.objectContaining({
          from: 'list',
          navigationId: expect.any(Number),
        }),
      )
    })

    it('survives a language change', async () => {
      await setup()
      await go('/about', { from: 'list' })
      await firstValueFrom(TestBed.inject(TranslateService).use('en'))
      await settle()

      expect(location.path()).toBe('/about-us')
      expect(location.getState()).toEqual(
        expect.objectContaining({ from: 'list' }),
      )
    })

    it('is handed to the route when going back', async () => {
      await setup()
      await go('/users/42', { from: 'list' })
      await go('/about')
      const navigate = vi.spyOn(router, 'navigateByUrl')
      location.back()
      await settle()

      expect(router.url).toBe('/users/42')
      expect(navigate).toHaveBeenCalledWith('/users/42', {
        skipLocationChange: true,
        state: { from: 'list' },
      })
      expect(location.getState()).toEqual(
        expect.objectContaining({ from: 'list' }),
      )
    })
  })

  describe('stored history', () => {
    const entries = (count: number) =>
      Array.from({ length: count }, (_, i) => ({
        originalPath: `/users/${i}`,
        translatedPath: `/usuarios/${i}`,
      }))
    const store = (value: unknown) => {
      const state = TestBed.inject(NgxTranslateRoutesStateService)
      state.setItem(lastRouteKey, value)
      return state.getItem<{ originalPath: string }[]>(lastRouteKey) ?? []
    }

    it('keeps only the latest entries in localStorage', async () => {
      await setup()
      const stored = store(entries(maxStoredRoutes + 50))

      expect(stored).toHaveLength(maxStoredRoutes)
      expect(stored.at(-1)?.originalPath).toBe(`/users/${maxStoredRoutes + 49}`)
    })

    it('keeps the cookie within the size browsers accept', async () => {
      await setup('es', withCookieCache())
      const stored = store(entries(500))

      expect(document.cookie.length).toBeLessThan(4096)
      expect(stored.length).toBeGreaterThan(10)
      expect(stored.at(-1)?.originalPath).toBe('/users/499')
    })

    it('moves a page visited again to the end, without duplicating it', async () => {
      await setup()
      await go('/about')
      await go('/users')
      await go('/about')

      const stored = JSON.parse(localStorage.getItem(lastRouteKey) ?? '[]')
      expect(stored).toEqual([
        { originalPath: '/users', translatedPath: '/usuarios' },
        { originalPath: '/about', translatedPath: '/sobre' },
      ])
    })
  })
})

// The setup of the README: `fallbackLang` only, nobody has called `translate.use()` yet.
describe('an app that has not picked a language', () => {
  const settle = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms))
  const translations: Record<string, TranslationObject> = {
    en: { routes: { about: { root: 'about-us', params: { name: 'title' } } } },
    es: { routes: { about: { root: 'sobre', params: { name: 'nombre' } } } },
  }
  class SlowLoader implements TranslateLoader {
    getTranslation(lang: string) {
      return of(translations[lang]).pipe(delay(lang === 'es' ? 40 : 0))
    }
  }

  const setup = (...features: NgxTranslateRoutesFeature[]) => {
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([
          { path: '', component: PageComponent },
          { path: 'about', component: PageComponent },
        ]),
        provideTranslateService({
          fallbackLang: 'en',
          loader: provideTranslateLoader(SlowLoader),
        }),
        provideNgxTranslateRoutes(
          { availableLanguages: ['en', 'es'] },
          ...features,
        ),
      ],
    })
    return {
      router: TestBed.inject(Router),
      location: TestBed.inject(Location),
      translate: TestBed.inject(TranslateService),
    }
  }
  afterEach(() => localStorage.clear())

  it('puts the fallback language in the path when the default is included', async () => {
    const { router, location, translate } = setup(
      withLanguageInPath({ includeDefault: true }),
    )
    await router.navigateByUrl('/about')
    await settle()

    expect(translate.getCurrentLang()).toBeNull()
    expect(location.path()).toBe('/en/about-us')
  })

  it('leaves the fallback language out of the path by default', async () => {
    const { router, location } = setup(withLanguageInPath())
    await router.navigateByUrl('/about')
    await settle()

    expect(location.path()).toBe('/about-us')
  })

  it('does not translate the query params, as with any default language', async () => {
    const { router, location } = setup(withQueryParamsTranslation())
    await router.navigateByUrl('/about?name=1')
    await settle()

    expect(location.path()).toBe('/about-us?name=1')
  })

  it('translates a URL to a language it still has to load', async () => {
    const { router, translate } = setup(
      withLanguageInPath({ includeDefault: true }),
      withQueryParamsTranslation(),
    )
    await router.navigateByUrl('/about')
    await settle()
    const service = TestBed.inject(NgxTranslateRoutesService)

    expect(await service.translateUrl('/about?name=1', 'es')).toBe(
      '/es/sobre?nombre=1',
    )
    expect(await service.translateUrl('/', 'es')).toBe('/es')
    expect(translate.getCurrentLang()).toBeNull()
  })

  it('follows the language picked later, even if it is slow to load', async () => {
    const { router, location, translate } = setup(
      withLanguageInPath({ includeDefault: true }),
    )
    await router.navigateByUrl('/about')
    await settle()
    translate.use('es')
    await settle(100)

    expect(translate.getCurrentLang()).toBe('es')
    expect(location.path()).toBe('/es/sobre')
  })

  it('uses the language picked while the app boots, not the fallback', async () => {
    const { router, location, translate } = setup(
      withLanguageInPath({ includeDefault: true }),
    )
    translate.use('es')
    await router.navigateByUrl('/about')
    await settle(100)

    expect(translate.getCurrentLang()).toBe('es')
    expect(location.path()).toBe('/es/sobre')
  })
})
