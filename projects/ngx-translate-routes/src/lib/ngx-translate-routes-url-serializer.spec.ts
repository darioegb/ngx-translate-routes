import { Location } from '@angular/common'
import { MOCK_PLATFORM_LOCATION_CONFIG } from '@angular/common/testing'
import {
  ApplicationInitStatus,
  Component,
  NgModule,
  provideZonelessChangeDetection,
} from '@angular/core'
import { TestBed } from '@angular/core/testing'
import {
  NavigationEnd,
  Router,
  RouterModule,
  Routes,
  provideRouter,
} from '@angular/router'
import {
  TranslateLoader,
  TranslateService,
  TranslationObject,
  provideTranslateLoader,
  provideTranslateService,
} from '@ngx-translate/core'
import { delay, firstValueFrom, of, throwError } from 'rxjs'
import {
  withLanguageInPath,
  withQueryParamsTranslation,
  withRouteTranslationStrategy,
} from './ngx-translate-routes.features'
import { NgxTranslateRoutesFeature } from './ngx-translate-routes.interfaces'
import { provideNgxTranslateRoutes } from './ngx-translate-routes.providers'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'
import { NgxTranslateRoutesService } from './ngx-translate-routes.service'

@Component({ template: '' })
class PageComponent {}

const TRANSLATIONS: Record<string, TranslationObject> = {
  en: { routes: { about: 'about-us' } },
  es: {
    routes: {
      about: 'sobre',
      team: 'compañía',
      left: 'right',
      right: 'left',
      empty: '',
      users: { root: 'usuarios', profile: 'perfil' },
      search: { root: 'buscar', params: { term: 'termino' } },
      settings: 'ajustes',
      help: 'ayuda',
      module: 'modulo',
    },
  },
}

let broken = false

class SlowLoader implements TranslateLoader {
  getTranslation(lang: string) {
    if (broken) return throwError(() => new Error('offline'))
    return of(TRANSLATIONS[lang]).pipe(delay(5))
  }
}

const page = { component: PageComponent }

@NgModule({ imports: [RouterModule.forChild([{ path: 'settings', ...page }])] })
class LazyModule {}

const ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'about' },
  { path: 'about', ...page },
  { path: 'old', redirectTo: 'about' },
  { path: 'left', ...page },
  { path: 'right', ...page },
  { path: 'empty', ...page },
  { path: 'search', ...page },
  {
    path: 'team/:id',
    ...page,
    children: [
      { path: '', ...page },
      { path: 'settings', ...page },
      { path: 'help', ...page, outlet: 'side' },
    ],
  },
  {
    path: 'users',
    loadChildren: () =>
      Promise.resolve<Routes>([
        { path: 'profile/:id', ...page },
        { path: 'settings', ...page, data: { skipTranslation: true } },
      ]),
  },
  { path: 'help', ...page, outlet: 'side' },
  { path: 'module', loadChildren: () => Promise.resolve(LazyModule) },
  {
    matcher: (segments) =>
      segments[0]?.path === 'help' && segments.length === 3
        ? { consumed: segments, posParams: { id: segments[2] } }
        : null,
    ...page,
  },
  // A layout, and a route that matches anything.
  { path: '', ...page, children: [{ path: 'help', ...page }] },
  { path: ':slug', ...page },
  { path: '**', ...page, data: { skipTranslation: true } },
]

describe('the URL serializer', () => {
  let router: Router
  let location: Location
  let translate: TranslateService

  const settle = () => new Promise((resolve) => setTimeout(resolve, 30))
  const open = async (
    url: string,
    features: NgxTranslateRoutesFeature[] = [
      withLanguageInPath({ includeDefault: true }),
      withQueryParamsTranslation(),
    ],
  ) => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter(ROUTES),
        provideTranslateService({
          fallbackLang: 'en',
          loader: provideTranslateLoader(SlowLoader),
        }),
        {
          provide: MOCK_PLATFORM_LOCATION_CONFIG,
          useValue: { startUrl: `http://localhost${url}` },
        },
        provideNgxTranslateRoutes(
          { availableLanguages: ['en', 'es'] },
          ...features,
        ),
      ],
    })
    await TestBed.inject(ApplicationInitStatus).donePromise
    router = TestBed.inject(Router)
    location = TestBed.inject(Location)
    translate = TestBed.inject(TranslateService)
    router.initialNavigation()
    await settle()
  }
  const original = () => TestBed.inject(NgxTranslateRoutesService).originalUrl()
  const shown = () => decodeURI(location.path(true))

  const cases = [
    ['/es/sobre', '/about', '/es/sobre'],
    ['/es', '/about', '/es/sobre'],
    ['/', '/about', '/en/about-us'],
    ['/ES/sobre', '/about', '/es/sobre'],
    ['/es/old', '/about', '/es/sobre'],
    // Two routes that swap their names.
    ['/es/right', '/left', '/es/right'],
    ['/es/left', '/right', '/es/left'],
    ['/es/empty', '/empty', '/es/empty'],
    ['/es/compañía/sobre/ajustes', '/team/sobre/settings', undefined],
    ['/es/usuarios/perfil/sobre', '/users/profile/sobre', undefined],
    ['/es/users/profile/1', '/users/profile/1', '/es/usuarios/perfil/1'],
    ['/usuarios/perfil/1', '/users/profile/1', '/es/usuarios/perfil/1'],
    ['/es/usuarios/settings', '/users/settings', '/users/settings'],
    ['/es/ayuda', '/help', '/es/ayuda'],
    ['/es/anything', '/anything', '/es/anything'],
    // Lazy routes of an NgModule, only known once the router has loaded them.
    ['/es/modulo/ajustes', '/module/settings', '/es/modulo/ajustes'],
    // A route with a matcher.
    ['/es/ayuda/ajustes/1', '/help/settings/1', '/es/ayuda/ajustes/1'],
    ['/es/ayuda/ajustes/sobre', '/help/settings/sobre', undefined],
    ['/en/help/settings/about', '/help/settings/about', undefined],
    ['/no/such/page', '/no/such/page', '/no/such/page'],
    ['/es/compañía/7;view=big?tab=a%26b#top', '/team/7;view=big?tab=a%26b#top'],
    ['/es/buscar?termino=a&termino=b&x=1', '/search?term=a&term=b&x=1'],
    ['/es/sobre(side:help)', '/about(side:help)'],
  ] as const
  for (const [url, route, final = url] of cases) {
    it(`opens ${url}`, async () => {
      await open(encodeURI(decodeURI(url)).replace('%2526', '%26'))
      expect(decodeURI(original())).toBe(route)
      expect(shown()).toBe(final)
    })
  }

  it('serialises and parses back every route in every language', async () => {
    await open('/es/sobre')
    await router.navigateByUrl('/users/profile/1')
    for (const lang of ['en', 'es']) {
      await firstValueFrom(translate.use(lang))
      for (const url of [
        '/about',
        '/left',
        '/right',
        '/search?term=a',
        '/team/about/settings',
        '/team/sobre/settings',
        '/users/profile/perfil',
        '/users/settings',
        '/help',
        '/some-slug',
      ]) {
        const tree = router.parseUrl(url)
        expect(tree.toString()).toBe(url)
        const back = router.parseUrl(router.serializeUrl(tree))
        expect(back.toString()).toBe(url)
      }
    }
  })

  it('works without the language in the URL', async () => {
    await open('/sobre', [])
    expect(translate.getCurrentLang()).toBe('es')
    expect(original()).toBe('/about')
    expect(shown()).toBe('/sobre')

    await router.navigateByUrl('/team/7')
    await firstValueFrom(translate.use('en'))
    await settle()
    expect(shown()).toBe('/team/7')
    await router.navigateByUrl('/about')
    expect(shown()).toBe('/about-us')
  })

  it('reads the URLs of a translation strategy', async () => {
    await open('/es/x-about', [
      withLanguageInPath(),
      withRouteTranslationStrategy((route) => `x-${route}`, ['about']),
    ])
    expect(original()).toBe('/about')
    expect(shown()).toBe('/es/x-about')
  })

  it('goes back to an entry in another language', async () => {
    await open('/es/sobre')
    await router.navigateByUrl('/team/7')
    await firstValueFrom(translate.use('en'))
    await settle()
    expect(shown()).toBe('/en/team/7')
    location.back()
    await settle()
    expect(shown()).toBe('/es/sobre')
    expect(translate.getCurrentLang()).toBe('es')
  })

  it('does not show another page while it loads the language of an entry', async () => {
    await open('/en/about-us')
    expect(translate.getTranslations('es')).toBeUndefined()
    // Entries left from before a reload.
    location.go(encodeURI('/es/compañía/7'), '', { navigationId: 1, from: 'a' })
    await router.navigateByUrl('/left')
    const visited: string[] = []
    const states: unknown[] = []
    router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) return
      visited.push(original())
      states.push(router.currentNavigation()?.extras.state)
    })

    location.back()
    await settle()
    expect(visited).toEqual(['/team/7'])
    expect(states).toEqual([{ from: 'a' }])
    expect(shown()).toBe('/es/compañía/7')

    location.forward()
    await settle()
    expect(original()).toBe('/left')
  })

  it('emits languageChange$ once the URL is translated', async () => {
    await open('/es/sobre')
    const urls: string[] = []
    TestBed.inject(NgxTranslateRoutesService).languageChange$.subscribe(() =>
      urls.push(shown()),
    )
    translate.use('en')
    await settle()
    expect(urls).toEqual(['/en/about-us'])
  })

  it('gives translated URLs to the events', async () => {
    await open('/es/sobre')
    const urls: string[] = []
    router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) urls.push(event.urlAfterRedirects)
    })
    await router.navigateByUrl('/left')
    expect(urls).toEqual(['/es/right'])
  })

  it('resolves relative links and relative navigation', async () => {
    await open('/es/compañía/7'.replace('ñí', '%C3%B1%C3%AD'))
    const route = router.routerState.root.firstChild!
    await router.navigate(['settings'], { relativeTo: route })
    expect(shown()).toBe('/es/compañía/7/ajustes')
    await router.navigate(['../..', '8'], {
      relativeTo: router.routerState.root.firstChild!.firstChild,
    })
    expect(shown()).toBe('/es/compañía/8')
  })

  it('translates a URL to another language', async () => {
    await open('/')
    const service = TestBed.inject(NgxTranslateRoutesService)
    expect(await service.translateUrl('/users/profile/sobre?a=1', 'es')).toBe(
      '/es/usuarios/perfil/sobre?a=1',
    )
    await expect(service.translateUrl('/about', 'fr')).rejects.toThrow('fr')
  })

  it('gives the app original names, whatever the URL says', async () => {
    await open('/es/buscar?termino=a')

    expect(router.routerState.snapshot.root.queryParams).toEqual({ term: 'a' })
    const exact = {
      paths: 'exact',
      queryParams: 'ignored',
      fragment: 'ignored',
      matrixParams: 'ignored',
    } as const
    expect(router.isActive('/search', exact)).toBe(true)
    expect(router.isActive('/about', exact)).toBe(false)
  })

  it('gives the original URL of the page and of any other', async () => {
    await open('/es/sobre?a=1')
    const service = TestBed.inject(NgxTranslateRoutesService)

    expect(router.url).toBe('/es/sobre?a=1')
    expect(service.originalUrl()).toBe('/about?a=1')
    expect(service.getOriginalUrl('/es/usuarios/perfil/7#top')).toBe(
      '/users/profile/7#top',
    )
    await firstValueFrom(translate.use('en'))
    await settle()
    expect(router.url).toBe('/en/about-us?a=1')
    expect(service.originalUrl()).toBe('/about?a=1')
  })

  it('leaves the URL the app wrote on its own when the language changes', async () => {
    await open('/es/sobre')
    await router.navigateByUrl('/left', { skipLocationChange: true })
    expect(shown()).toBe('/es/sobre')
    await firstValueFrom(translate.use('en'))
    await settle()
    expect(original()).toBe('/left')
    expect(shown()).toBe('/es/sobre')
  })

  it('writes the language that is current when a navigation ends', async () => {
    await open('/es/sobre')
    const navigation = router.navigateByUrl('/left')
    await firstValueFrom(translate.use('en'))
    await navigation
    await settle()
    expect(shown()).toBe('/en/left')
  })

  it('goes back to the URL a guard was given', async () => {
    await open('/es/sobre')
    let returnUrl = ''
    router.resetConfig([
      {
        path: 'team/:id',
        ...page,
        canActivate: [
          (_: unknown, state: { url: string }) => {
            if (returnUrl) return true
            returnUrl = state.url
            return router.parseUrl('/login')
          },
        ],
      },
      { path: 'login', ...page },
    ])
    await router.navigateByUrl('/team/7')
    expect(shown()).toBe('/es/login')
    expect(decodeURI(returnUrl)).toBe('/es/compañía/7')

    await firstValueFrom(translate.use('en'))
    await router.navigateByUrl(returnUrl)
    expect(shown()).toBe('/en/team/7')
  })

  it('does not translate a page that does not exist', async () => {
    await open('/es/sobre')
    router.resetConfig([
      { path: 'about', ...page },
      { path: '**', ...page },
    ])
    await router.navigateByUrl('/about/team/x')
    expect(shown()).toBe('/es/about/team/x')
  })

  it('reads a nested `routePrefix`', async () => {
    await open('/')
    translate.setTranslation('es', { nav: { paths: { about: 'acerca' } } })
    TestBed.inject(NGX_TRANSLATE_ROUTES_CONFIG).routePrefix = 'nav.paths'

    expect(router.parseUrl('/es/acerca').toString()).toBe('/about')
  })

  it('still boots when a language cannot be loaded', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    broken = true
    await open('/es/about')
    broken = false

    expect(original()).toBe('/about')
    expect(log).toHaveBeenCalledWith(
      'Error translating the URL:',
      new Error('offline'),
    )
    log.mockRestore()
  })
})
