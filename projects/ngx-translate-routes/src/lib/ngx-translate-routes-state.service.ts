import {
  Injectable,
  PLATFORM_ID,
  inject,
  TransferState,
  makeStateKey,
  DOCUMENT,
} from '@angular/core'
import { isPlatformBrowser, isPlatformServer } from '@angular/common'
import { RoutePath } from './ngx-translate-routes.interfaces'
import {
  lastRouteKey,
  maxCookieValueLength,
  maxStoredRoutes,
  millisecondsInADay,
} from './ngx-translate-routes.constants'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'

const ROUTE_STATE_KEY = makeStateKey<RoutePath[]>('ngx-translate-routes-state')
const PRELOADED_ROUTES_KEY = makeStateKey<Record<string, string>>(
  'ngx-translate-routes-preloaded',
)

@Injectable({
  providedIn: 'root',
})
export class NgxTranslateRoutesStateService {
  private readonly transferState = inject(TransferState)
  private readonly platformId = inject(PLATFORM_ID)
  private readonly document = inject(DOCUMENT)
  private readonly config = inject(NGX_TRANSLATE_ROUTES_CONFIG)

  private readonly isServer = isPlatformServer(this.platformId)
  private readonly isBrowser = isPlatformBrowser(this.platformId)

  setItem<T>(key: string, value: T): void {
    if (this.isServer && key === lastRouteKey && Array.isArray(value)) {
      this.transferState.set(ROUTE_STATE_KEY, value as RoutePath[])
    } else if (this.isBrowser) {
      this.storeInBrowser(key, value)
    }
  }

  private storeInBrowser<T>(key: string, value: T): void {
    if (this.config.cacheMethod === 'cookies') {
      const expiry = new Date()
      expiry.setTime(
        expiry.getTime() +
          (this.config.cookieExpirationDays ?? 30) * millisecondsInADay,
      )
      const sameSite = this.config.cookieSameSite ?? 'Lax'
      // Secure requires HTTPS, so only add it when the page is actually served over it.
      const secure =
        this.document.location?.protocol === 'https:' ? '; Secure' : ''
      this.document.cookie = `${key}=${this.toCookieValue(value)}; expires=${expiry.toUTCString()}; path=/; SameSite=${sameSite}${secure}`
    } else {
      const stored = Array.isArray(value)
        ? value.slice(-maxStoredRoutes)
        : value
      localStorage.setItem(key, JSON.stringify(stored))
    }
  }

  /** Browsers discard a cookie that is too big, so the oldest entries of a list go first. */
  private toCookieValue(value: unknown): string {
    const encode = (content: unknown) =>
      encodeURIComponent(JSON.stringify(content))
    if (!Array.isArray(value)) return encode(value)

    let entries = value.slice(-maxStoredRoutes)
    while (entries.length && encode(entries).length > maxCookieValueLength) {
      entries = entries.slice(1)
    }
    return encode(entries)
  }

  getItem<T>(key: string): T | null {
    if (!this.isBrowser) return null

    if (key === lastRouteKey) {
      const transferredValue = this.transferState.get(ROUTE_STATE_KEY, null)
      if (transferredValue) {
        this.transferState.remove(ROUTE_STATE_KEY)
        return transferredValue as T
      }
    }

    return this.getFromStorage<T>(key)
  }

  removeItem(key: string): void {
    if (this.isBrowser) {
      if (this.config.cacheMethod === 'cookies') {
        this.document.cookie = `${key}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`
      } else {
        localStorage.removeItem(key)
      }
    }
  }

  setPreloadedRoutes(routes: Record<string, string>): void {
    if (this.isServer) {
      this.transferState.set(PRELOADED_ROUTES_KEY, routes)
    }
  }

  getPreloadedRoutes(): Record<string, string> | null {
    if (this.isBrowser) {
      const preloaded = this.transferState.get(PRELOADED_ROUTES_KEY, null)
      if (preloaded) {
        this.transferState.remove(PRELOADED_ROUTES_KEY)
        return preloaded
      }
    }
    return null
  }

  isServerSide(): boolean {
    return this.isServer
  }

  isClientSide(): boolean {
    return this.isBrowser
  }

  private getFromStorage<T>(key: string): T | null {
    if (!this.isBrowser) return null

    if (this.config.cacheMethod === 'cookies') {
      const matches = this.document.cookie.match(
        new RegExp(`(?:^|; )${this.escapeRegExp(key)}=([^;]*)`),
      )
      return matches ? this.parseCookieValue<T>(matches[1]) : null
    }

    return this.parseJson<T>(localStorage.getItem(key))
  }

  /** Cookies written before v4 were not encoded, so the raw value is the fallback. */
  private parseCookieValue<T>(raw: string): T | null {
    let decoded = raw
    try {
      decoded = decodeURIComponent(raw)
    } catch {
      // Not valid percent-encoding, it can only be an old raw value.
    }
    return this.parseJson<T>(decoded) ?? this.parseJson<T>(raw)
  }

  /** Stored state is only a cache: unreadable content counts as nothing stored. */
  private parseJson<T>(value: string | null): T | null {
    if (!value) return null
    try {
      return JSON.parse(value) as T
    } catch {
      return null
    }
  }

  private escapeRegExp(value: string): string {
    return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
  }
}
