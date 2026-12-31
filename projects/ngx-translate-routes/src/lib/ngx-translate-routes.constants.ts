import { NgxTranslateRoutesResolvedConfig } from './ngx-translate-routes.interfaces'

export const DEFAULT_CONFIG: NgxTranslateRoutesResolvedConfig = {
  availableLanguages: ['en'],
  routePrefix: 'routes',
  enableTitleTranslate: true,
  titlePrefix: 'titles',
  enableLanguageInPath: false,
  includeDefaultLanguageInPath: false,
  enableQueryParamsTranslate: false,
  routeSuffixesWithQueryParams: { route: 'root', params: 'params' },
  routesUsingStrategy: [],
}
