import {
  provideClientHydration,
  withNoIncrementalHydration,
} from '@angular/platform-browser'
import { provideNgxTranslateRoutesSsr } from 'projects/ngx-translate-routes/ssr/public-api'

import { translateRoutesConfig } from './translate-routes.config'

/**
 * SSR build (default). The `client` build configuration replaces this file
 * with `rendering.providers.client.ts` - see angular.json.
 */
export const renderingProviders = [
  provideClientHydration(withNoIncrementalHydration()),
  provideNgxTranslateRoutesSsr(translateRoutesConfig),
]
