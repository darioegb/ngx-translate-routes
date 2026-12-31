import {
  makeNgxTranslateRoutesFeature,
  NgxTranslateRoutesFeature,
} from 'ngx-translate-routes'

/**
 * Does nothing: routes are always translated on the server.
 *
 * @deprecated Since v5, remove it. It will be deleted in v6, with this entry point.
 */
export function withSsr(): NgxTranslateRoutesFeature {
  return makeNgxTranslateRoutesFeature('Ssr')
}
