import { TestBed } from '@angular/core/testing'
import {
  NgxTranslateRoutesResolvedConfig,
  provideNgxTranslateRoutes,
} from 'ngx-translate-routes'
import { NGX_TRANSLATE_ROUTES_CONFIG } from '../src/lib/ngx-translate-routes.token'
import { withSsr } from './providers'

describe('withSsr', () => {
  it('should turn on SSR route translation and keep the base config', () => {
    TestBed.configureTestingModule({
      providers: [
        provideNgxTranslateRoutes(
          { availableLanguages: ['en', 'es'] },
          withSsr(),
        ),
      ],
    })

    const config: NgxTranslateRoutesResolvedConfig = TestBed.inject(
      NGX_TRANSLATE_ROUTES_CONFIG,
    )
    expect(config.enableSsrRouteTranslation).toBe(true)
    expect(config.availableLanguages).toEqual(['en', 'es'])
  })

  it('should leave SSR route translation off without it', () => {
    TestBed.configureTestingModule({ providers: [provideNgxTranslateRoutes()] })

    expect(
      TestBed.inject(NGX_TRANSLATE_ROUTES_CONFIG).enableSsrRouteTranslation,
    ).toBe(false)
  })
})
