import { InjectionToken } from '@angular/core'
import { NgxTranslateRoutesResolvedConfig } from './ngx-translate-routes.interfaces'

/** @internal */
export const NGX_TRANSLATE_ROUTES_CONFIG =
  new InjectionToken<NgxTranslateRoutesResolvedConfig>(
    'NGX_TRANSLATE_ROUTES_CONFIG',
  )
