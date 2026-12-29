import { Location } from '@angular/common'
import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core'
import {
  TranslateLoader,
  TranslateService,
  TranslationObject,
  provideTranslateLoader,
  provideTranslateService,
} from '@ngx-translate/core'
import { Observable, of } from 'rxjs'
import { provideNgxTranslateRoutes } from '../lib/ngx-translate-routes.providers'
import { makeNgxTranslateRoutesFeature } from '../lib/ngx-translate-routes.features'
import { NgxTranslateRoutesResolvedConfig } from '../lib/ngx-translate-routes.interfaces'

export type Translations = Record<string, TranslationObject>

class StaticTranslateLoader implements TranslateLoader {
  constructor(private readonly translations: Translations) {}

  getTranslation(lang: string): Observable<TranslationObject> {
    return of(this.translations[lang] ?? {})
  }
}

/**
 * Registers a real `TranslateService` backed by in-memory translations.
 * Every language is preloaded and `defaultLang` is set as both fallback and
 * current language, mirroring the old `ngx-translate-testing` behaviour.
 */
export function provideTestTranslations(
  translations: Translations,
  defaultLang = 'en',
): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideTranslateService({
      loader: provideTranslateLoader(
        () => new StaticTranslateLoader(translations),
      ),
      fallbackLang: defaultLang,
      lang: defaultLang,
      langs: Object.keys(translations),
    }),
    provideEnvironmentInitializer(() => {
      const translate = inject(TranslateService)
      for (const [lang, value] of Object.entries(translations)) {
        translate.setTranslation(lang, value)
      }
    }),
  ])
}

/** Shorthand used by the specs: put `envProvider` in TestBed `providers`. */
export function createTranslateSetup(
  translations: Translations,
  defaultLang = 'en',
) {
  return {
    envProvider: provideTestTranslations(translations, defaultLang),
  }
}

export function createRouterMock(
  config: unknown[] = [],
  url = '/about',
  events: Observable<unknown> = of('/'),
) {
  return {
    config,
    events,
    url,
    routerState: {
      snapshot: { root: { firstChild: null, children: [], data: {} } },
    },
    parseUrl: vi.fn((urlToParse: string) => {
      const segments = urlToParse
        .split('/')
        .filter((s) => s)
        .map((path) => ({ path, parameters: {} }))
      return {
        root: {
          children: {
            primary: {
              segments:
                segments.length > 0 ? segments : [{ path: '', parameters: {} }],
            },
          },
        },
      }
    }),
    createUrlTree: vi.fn((commands: unknown[]) => {
      const filteredCommands = commands?.filter((cmd) => cmd) || []

      if (filteredCommands.length === 0) {
        return { toString: () => url }
      }

      const joined = filteredCommands.join('/')
      const newUrl = joined.startsWith('/') ? joined : '/' + joined

      return {
        toString: () => newUrl,
      }
    }),
    navigateByUrl: vi.fn().mockResolvedValue(true),
    navigate: vi.fn().mockResolvedValue(true),
  }
}

export function createActivatedRouteMock(
  data: Record<string, unknown> = {},
  params: Record<string, unknown> = {},
  queryParams: Record<string, unknown> = {},
) {
  return {
    firstChild: {
      firstChild: {
        firstChild: {
          snapshot: {
            data,
            params,
            queryParams,
            paramMap: {
              get: (key: string) => params[key] || null,
            },
          },
        },
      },
    },
  }
}

export function createLocationMock(path = '/current-path') {
  let currentPath = path

  return {
    path: vi.fn(() => currentPath),
    go: vi.fn((newPath: string) => {
      currentPath = newPath
    }),
    getState: vi.fn(() => null),
    back: vi.fn(),
    forward: vi.fn(),
    prepareExternalUrl: vi.fn((url: string) => url),
    replaceState: vi.fn((newPath: string) => {
      currentPath = newPath
    }),
  } as unknown as ReturnType<typeof vi.fn> & Location
}

/**
 * Registers the library from a resolved (flat) config, the shape it works with internally.
 * The base options go to the config and the rest through a feature, like `withX()` would.
 */
export function provideNgxTranslateRoutesFromResolved(
  options: Partial<NgxTranslateRoutesResolvedConfig> = {},
): EnvironmentProviders {
  const { availableLanguages, routePrefix, onError, ...rest } = options
  return provideNgxTranslateRoutes(
    { availableLanguages, routePrefix, onError },
    makeNgxTranslateRoutesFeature('Test', rest),
  )
}
