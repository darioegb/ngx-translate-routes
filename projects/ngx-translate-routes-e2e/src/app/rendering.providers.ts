import {
  provideClientHydration,
  withNoIncrementalHydration,
} from '@angular/platform-browser'
import { provideNgxTranslateRoutes } from 'projects/ngx-translate-routes/src/public-api'
import { withSsr } from 'projects/ngx-translate-routes/ssr/public-api'

import {
  translateRoutesConfig,
  translateRoutesFeatures,
} from './translate-routes.config'

/**
 * SSR build (default). The `client` build configuration replaces this file
 * with `rendering.providers.client.ts` - see angular.json.
 */
export const renderingProviders = [
  provideClientHydration(withNoIncrementalHydration()),
  provideNgxTranslateRoutes(
    translateRoutesConfig,
    ...translateRoutesFeatures,
    withSsr(),
  ),
]
