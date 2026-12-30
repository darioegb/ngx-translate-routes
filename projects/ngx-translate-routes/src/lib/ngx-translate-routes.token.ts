import { InjectionToken } from '@angular/core'
import { NgxTranslateRoutesResolvedConfig } from './ngx-translate-routes.interfaces'

/** @internal */
export const NGX_TRANSLATE_ROUTES_CONFIG =
  new InjectionToken<NgxTranslateRoutesResolvedConfig>(
    'NGX_TRANSLATE_ROUTES_CONFIG',
  )

/**
 * Set by `withSeoLinks()`. A token, so the implementation stays out of the bundle without it.
 * @internal
 */
export const NGX_TRANSLATE_ROUTES_SEO_LINKS = new InjectionToken<{
  update(): Promise<void>
}>('NGX_TRANSLATE_ROUTES_SEO_LINKS')
