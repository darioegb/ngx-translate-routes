import { provideNgxTranslateRoutes } from 'projects/ngx-translate-routes/src/public-api'

import { translateRoutesConfig } from './translate-routes.config'

/**
 * Client-only build (`-c client`): no server, no hydration, and the plain
 * browser provider instead of the SSR one. Replaces `rendering.providers.ts`.
 */
export const renderingProviders = [
  provideNgxTranslateRoutes(translateRoutesConfig),
]
