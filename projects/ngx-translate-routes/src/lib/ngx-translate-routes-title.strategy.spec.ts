import { Component } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Title } from '@angular/platform-browser'
import { provideRouter, Router, Routes, TitleStrategy } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { NgxTranslateRoutesTitleStrategy } from './ngx-translate-routes-title.strategy'
import { NgxTranslateRoutesHelperService } from './ngx-translate-routes-helper.service'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'
import { DEFAULT_CONFIG } from './ngx-translate-routes.constants'
import { TRANSLATIONS } from '../test'
import { provideTestTranslations } from '../test/test-helpers'

@Component({ template: '' })
class PageComponent {}

const ROUTES: Routes = [
  { path: 'about', title: 'about', component: PageComponent },
  { path: 'legacy', data: { title: 'about' }, component: PageComponent },
  {
    path: 'both',
    title: 'about',
    data: { title: 'profile' },
    component: PageComponent,
  },
  {
    path: 'dashboard',
    title: 'Dashboard',
    data: { skipTranslation: true },
    component: PageComponent,
  },
  {
    path: 'dashboard-plain',
    title: 'Plain Dashboard',
    component: PageComponent,
  },
  { path: 'untitled', component: PageComponent },
  { path: 'user/:id', title: 'user', component: PageComponent },
  {
    path: 'nested',
    children: [{ path: 'profile', title: 'profile', component: PageComponent }],
  },
]

describe('NgxTranslateRoutesTitleStrategy', () => {
  let strategy: NgxTranslateRoutesTitleStrategy
  let router: Router
  let title: Title
  let translate: TranslateService
  let helper: NgxTranslateRoutesHelperService
  let onError: ReturnType<typeof vi.fn>

  const flush = () => new Promise((resolve) => setTimeout(resolve, 20))
  const go = async (url: string) => {
    await router.navigateByUrl(url)
    await flush()
  }
  const setup = (config: object = {}) => {
    onError = vi.fn()
    TestBed.configureTestingModule({
      providers: [
        provideRouter(ROUTES),
        provideTestTranslations(TRANSLATIONS, 'en'),
        {
          provide: NGX_TRANSLATE_ROUTES_CONFIG,
          useValue: {
            ...DEFAULT_CONFIG,
            availableLanguages: ['en', 'es'],
            onError,
            ...config,
          },
        },
        NgxTranslateRoutesTitleStrategy,
        {
          provide: TitleStrategy,
          useExisting: NgxTranslateRoutesTitleStrategy,
        },
      ],
    })
    strategy = TestBed.inject(NgxTranslateRoutesTitleStrategy)
    router = TestBed.inject(Router)
    title = TestBed.inject(Title)
    translate = TestBed.inject(TranslateService)
    helper = TestBed.inject(NgxTranslateRoutesHelperService)
  }

  it('should translate the route title', async () => {
    setup()

    await go('/about')

    expect(title.getTitle()).toBe('About Us')
  })

  it('should still read the key from the deprecated data.title', async () => {
    setup()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await go('/legacy')

    expect(title.getTitle()).toBe('About Us')
    warn.mockRestore()
  })

  it('should warn once about data.title', async () => {
    setup()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await go('/legacy')
    await go('/about')
    await go('/legacy')

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain("title: 'about'")
    warn.mockRestore()
  })

  it('should prefer the route title over data.title and not warn', async () => {
    setup()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await go('/both')

    expect(title.getTitle()).toBe('About Us')
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })

  it('should use the title of the deepest route', async () => {
    setup()

    await go('/nested/profile')

    expect(title.getTitle()).toBe('Profile')
  })

  it('should use the title as written when the route skips translation', async () => {
    setup()

    await go('/dashboard')

    expect(title.getTitle()).toBe('Dashboard')
  })

  it('should keep the title as written when it has no translation', async () => {
    setup()

    await go('/dashboard-plain')

    expect(title.getTitle()).toBe('Plain Dashboard')
  })

  it('should leave the title alone for a route without one', async () => {
    setup()
    title.setTitle('Previous')

    await go('/untitled')

    expect(title.getTitle()).toBe('Previous')
  })

  it('should use the configured key prefix', async () => {
    setup({ titlePrefix: 'pages' })
    translate.setTranslation('en', { pages: { about: 'Custom About' } })

    await go('/about')

    expect(title.getTitle()).toBe('Custom About')
  })

  it('should interpolate the route params into the title', async () => {
    setup()
    translate.setTranslation('en', { titles: { user: 'User {{id}}' } })

    await go('/user/1')
    expect(title.getTitle()).toBe('User 1')

    await go('/user/2')
    expect(title.getTitle()).toBe('User 2')
  })

  it('should translate the title again in the new language on refresh()', async () => {
    setup()
    await go('/about')
    expect(title.getTitle()).toBe('About Us')

    helper.clearTranslationCache()
    await new Promise<void>((resolve) =>
      translate.use('es').subscribe(() => resolve()),
    )
    await strategy.refresh()

    expect(title.getTitle()).toBe('Sobre Nosotros')
  })

  it('should not let a slow translation overwrite a newer title', async () => {
    setup()
    const real = helper.getCachedTranslation.bind(helper)
    vi.spyOn(helper, 'getCachedTranslation').mockImplementation(
      (cacheKey, key, params) =>
        key === 'titles.about'
          ? new Promise((resolve) => setTimeout(() => resolve('slow'), 30))
          : real(cacheKey, key, params),
    )

    router.navigateByUrl('/about')
    await flush()
    await router.navigateByUrl('/legacy')
    await router.navigateByUrl('/nested/profile')
    await new Promise((resolve) => setTimeout(resolve, 60))

    expect(title.getTitle()).toBe('Profile')
  })

  it('should report a failing translation through onError', async () => {
    setup()
    const failure = new Error('no translations')
    vi.spyOn(helper, 'getCachedTranslation').mockRejectedValue(failure)

    await go('/about')

    expect(onError).toHaveBeenCalledWith(failure)
  })

  it('should log a failing translation when there is no onError', async () => {
    setup({ onError: undefined })
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(helper, 'getCachedTranslation').mockRejectedValue(new Error('x'))

    await go('/about')

    expect(log).toHaveBeenCalled()
  })

  it("should expose the strategy through Angular's TitleStrategy", () => {
    setup()

    expect(TestBed.inject(TitleStrategy)).toBe(strategy)
  })
})
