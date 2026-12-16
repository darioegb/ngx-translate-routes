import { provideNgxTranslateRoutes } from 'projects/ngx-translate-routes/src/public-api'

import {
  translateRoutesConfig,
  translateRoutesFeatures,
} from './translate-routes.config'

/**
 * Client-only build (`-c client`): no server, no hydration, and no `withSsr()`.
 * Replaces `rendering.providers.ts`.
 */
export const renderingProviders = [
  provideNgxTranslateRoutes(translateRoutesConfig, ...translateRoutesFeatures),
]
