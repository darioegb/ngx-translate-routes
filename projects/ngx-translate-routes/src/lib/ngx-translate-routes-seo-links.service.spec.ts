import { APP_BASE_HREF, Location, PlatformLocation } from '@angular/common'
import {
  ApplicationInitStatus,
  Component,
  Provider,
  provideZonelessChangeDetection,
} from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Router, provideRouter } from '@angular/router'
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
  withSeoLinks,
} from './ngx-translate-routes.features'
import {
  NgxTranslateRoutesFeature,
  SeoLinksOptions,
} from './ngx-translate-routes.interfaces'
import { provideNgxTranslateRoutes } from './ngx-translate-routes.providers'

@Component({ template: '' })
class PageComponent {}

const TRANSLATIONS: Record<string, TranslationObject> = {
  en: { routes: { about: 'about-us' } },
  es: { routes: { about: 'sobre', team: 'equipo' } },
  pt_BR: { routes: { about: 'sobre-nos' } },
}

describe('withSeoLinks', () => {
  let slow: string[]
  let broken: string[]
  let onError: ReturnType<typeof vi.fn<(error: unknown) => void>>

  class Loader implements TranslateLoader {
    getTranslation(lang: string) {
      if (broken.includes(lang)) return throwError(() => new Error('offline'))
      return of(TRANSLATIONS[lang]).pipe(delay(slow.includes(lang) ? 60 : 0))
    }
  }

  const settle = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms))
  const setup = async ({
    options,
    languages = ['en', 'es'],
    features = [withLanguageInPath()],
    providers = [],
    reportErrors = true,
  }: {
    options?: SeoLinksOptions
    languages?: string[]
    features?: NgxTranslateRoutesFeature[]
    providers?: Provider[]
    reportErrors?: boolean
  } = {}) => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([
          { path: '', component: PageComponent },
          { path: 'about', component: PageComponent },
          { path: 'team', component: PageComponent },
          {
            path: 'plain',
            component: PageComponent,
            data: { skipTranslation: true },
          },
          { path: '**', component: PageComponent },
        ]),
        provideTranslateService({
          fallbackLang: 'en',
          loader: provideTranslateLoader(Loader),
        }),
        provideNgxTranslateRoutes(
          {
            availableLanguages: languages,
            ...(reportErrors && { onError }),
          },
          ...features,
          withSeoLinks(options ?? { origin: 'https://example.com' }),
        ),
        ...providers,
      ],
    })
    await TestBed.inject(ApplicationInitStatus).donePromise
  }
  const go = async (url: string, ms?: number) => {
    await TestBed.inject(Router).navigateByUrl(url)
    await settle(ms)
  }
  const links = () =>
    [
      ...document.head.querySelectorAll(
        'link[rel="canonical"], link[rel="alternate"]',
      ),
    ].map((link) =>
      [
        link.getAttribute('hreflang') ?? link.getAttribute('rel'),
        link.getAttribute('href'),
      ].join(' '),
    )
  const clean = () => {
    localStorage.clear()
    document.head
      .querySelectorAll('link[rel="canonical"], link[rel="alternate"]')
      .forEach((link) => link.remove())
  }

  beforeEach(() => {
    slow = []
    broken = []
    onError = vi.fn<(error: unknown) => void>()
    clean()
  })
  afterEach(clean)

  it('adds the canonical and one link per language', async () => {
    await setup()
    await go('/about')

    expect(links()).toEqual([
      'canonical https://example.com/about-us',
      'en https://example.com/about-us',
      'es https://example.com/es/sobre',
      'x-default https://example.com/about-us',
    ])
  })

  it('updates the links when the language changes', async () => {
    await setup()
    await go('/about')
    await firstValueFrom(TestBed.inject(TranslateService).use('es'))
    await settle()

    expect(TestBed.inject(Location).path()).toBe('/es/sobre')
    expect(links()).toHaveLength(4)
    expect(links()[0]).toBe('canonical https://example.com/es/sobre')
  })

  it('leaves out the fragment and the query params, except the ones to keep', async () => {
    await setup({
      options: { origin: 'https://example.com/', queryParams: ['page'] },
    })
    await go('/about?utm_source=mail&page=2#top')

    expect(links()[0]).toBe('canonical https://example.com/about-us?page=2')
    expect(links()[2]).toBe('es https://example.com/es/sobre?page=2')
  })

  it('uses the origin and the base href of the app by default', async () => {
    await setup({
      options: {},
      providers: [{ provide: APP_BASE_HREF, useValue: '/shop/' }],
    })
    await go('/about')

    const { protocol, hostname, port } = TestBed.inject(PlatformLocation)
    const origin = `${protocol}//${hostname}${port ? `:${port}` : ''}`
    expect(links()[0]).toBe(`canonical ${origin}/shop/about-us`)
  })

  it('writes a region the way hreflang expects it', async () => {
    await setup({ languages: ['en', 'pt_BR'] })
    await go('/about')

    expect(links()).toContain('pt-BR https://example.com/pt_BR/sobre-nos')
  })

  it('only adds the canonical to a page with the same URL in every language', async () => {
    await setup()
    await go('/plain')

    expect(links()).toEqual(['canonical https://example.com/plain'])
  })

  it('replaces the canonical written in the index.html', async () => {
    document.head.insertAdjacentHTML(
      'beforeend',
      '<link rel="canonical" href="https://example.com/">' +
        '<link rel="alternate" type="application/rss+xml" href="/feed">',
    )
    await setup()
    await go('/about')

    expect(links()).toHaveLength(5)
    expect(links()).toContain('alternate /feed')
    expect(links()).not.toContain('canonical https://example.com/')
  })

  it('removes the links on a page that does not exist', async () => {
    await setup()
    await go('/about')
    await go('/nothing-here')

    expect(links()).toEqual([])
  })

  it('does not let a slow language bring back the previous page', async () => {
    slow = ['es']
    await setup()
    await go('/about', 0)
    await go('/team', 150)

    expect(links()[0]).toBe('canonical https://example.com/team')
    expect(links()).toHaveLength(4)
  })

  it('reports a language that fails to load and leaves no links', async () => {
    broken = ['es']
    await setup()
    await go('/about')

    expect(onError).toHaveBeenCalledWith(new Error('offline'))
    expect(links()).toEqual([])
  })

  it('logs the failure without `onError`', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    broken = ['es']
    await setup({ reportErrors: false })
    await go('/about')

    expect(log).toHaveBeenCalledWith(
      'Error creating the SEO links:',
      new Error('offline'),
    )
  })
})
