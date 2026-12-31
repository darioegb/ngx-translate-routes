import { Location } from '@angular/common'
import {
  DestroyRef,
  Injectable,
  PendingTasks,
  Signal,
  computed,
  inject,
  DOCUMENT,
} from '@angular/core'
import { TranslateService } from '@ngx-translate/core'
import {
  Router,
  NavigationEnd,
  NavigationStart,
  Route,
  LoadChildrenCallback,
} from '@angular/router'
import { filter } from 'rxjs/operators'
import { Observable, Subject } from 'rxjs'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { RoutePath } from './ngx-translate-routes.interfaces'
import {
  NGX_TRANSLATE_ROUTES_CONFIG,
  NGX_TRANSLATE_ROUTES_SEO_LINKS,
} from './ngx-translate-routes.token'
import { NgxTranslateRoutesHelperService } from './ngx-translate-routes-helper.service'
import { NgxTranslateRoutesTitleStrategy } from './ngx-translate-routes-title.strategy'
import { lastRouteKey } from './ngx-translate-routes.constants'
import { NgxTranslateRoutesStateService } from './ngx-translate-routes-state.service'
import { decodePath, translatedRoutes } from './ngx-translate-routes.utils'

@Injectable({
  providedIn: 'root',
})
export class NgxTranslateRoutesService {
  private readonly translate = inject(TranslateService)
  private readonly router = inject(Router)
  private readonly location = inject(Location)
  private readonly document = inject(DOCUMENT)
  private readonly helperService = inject(NgxTranslateRoutesHelperService)
  private readonly config = inject(NGX_TRANSLATE_ROUTES_CONFIG)
  private readonly stateService = inject(NgxTranslateRoutesStateService)
  private readonly titleStrategy = inject(NgxTranslateRoutesTitleStrategy, {
    optional: true,
  })
  private readonly seoLinks = inject(NGX_TRANSLATE_ROUTES_SEO_LINKS, {
    optional: true,
  })
  private readonly pendingTasks = inject(PendingTasks)
  private readonly _destroyRef = inject(DestroyRef)

  private readonly _languageChange = new Subject<void>()
  /** Emits once route translations for the new language have been applied. */
  readonly languageChange$: Observable<void> =
    this._languageChange.asObservable()

  /**
   * The current URL as the route config writes it, the same in every language: `/about` on
   * `/es/sobreNosotros`. It is `/` until the first navigation ends.
   */
  readonly originalUrl: Signal<string> = computed(() => {
    const url = this.router.lastSuccessfulNavigation()?.finalUrl
    return url ? this.getOriginalUrl(url.toString()) : '/'
  })

  /**
   * Set once the initial navigation's translation has finished. Language changes
   * before that belong to the app's bootstrap (e.g. `translate.use(savedLang)` in a
   * component, or the language the URL carries) and the initial translation already
   * applies them. Handling them would run `handleLanguageChange()` mid-bootstrap,
   * which clears the stored translated paths and breaks back/forward after a reload.
   */
  private _initialTranslationDone = false
  /** Language the current URL and title were last translated with. */
  private _lastAppliedLang: string | null = null
  /** The URL the app was opened on, when it is a translated one that has to be mapped back to its route. */
  private _directUrl: {
    path: string
    target: string
    language: string | null
  } | null = null

  /** Language of the translated URL the server was asked for, which can come without its prefix. */
  private _serverLanguage: string | null = null

  constructor() {
    this.translate.onLangChange
      .pipe(
        filter(
          ({ lang }) =>
            this._initialTranslationDone && lang !== this._lastAppliedLang,
        ),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe(() => {
        this.helperService.clearTranslationCache()
        this.handleLanguageChange().catch((error: unknown) => {
          if (this.config.onError) {
            this.config.onError(error)
          } else {
            console.error('Error handling the language change:', error)
          }
        })
      })
  }

  /**
   * The URL of a route in another language, without changing the current one, e.g. for the
   * links of a language selector: `translateUrl(router.url, 'es')` gives `/es/sobreNosotros`.
   * Query params and fragment are kept. Rejects for a language that is not available.
   */
  translateUrl(url: string, lang: string): Promise<string> {
    return this.helperService.translateUrl(url, lang)
  }

  /**
   * The opposite of `translateUrl()`: `/es/sobreNosotros` gives `/about`. For the URLs that the
   * router hands to a guard or an event. It only knows the languages loaded so far.
   */
  getOriginalUrl(url: string): string {
    return this.helperService.getOriginalUrl(url)
  }

  /* istanbul ignore next - SSR-specific route translation - difficult to test in browser environment */
  async handleServerSideRouteTranslation(): Promise<void> {
    const url = this.document.location?.pathname
    if (!url || url === '/') return

    const cleanUrl = url.split('?')[0]
    // The first one knows about language prefixes (`/es`, `/en/company`), the second one also
    // looks up a URL that starts like a route of the app.
    const direct = await this.helperService.resolveDirectUrl(cleanUrl)
    this._serverLanguage = direct?.language ?? null
    const resolved =
      direct ??
      (await this.helperService.detectLanguageFromTranslatedUrl(cleanUrl))
    if (resolved) {
      await this.registerRoute(cleanUrl, resolved.originalPath)
    }
  }

  /* istanbul ignore next - SSR route registration - difficult to test in browser environment */
  private async registerRoute(
    translatedUrl: string,
    originalUrl: string,
  ): Promise<void> {
    // The router matches its config against decoded segments.
    const translatedPath = decodePath(translatedUrl)
    const originalPath = decodePath(originalUrl)
    const originalRoute = this.router.config.find(
      (route) =>
        route.path === originalPath ||
        (originalPath === '/' && (route.path === '' || route.redirectTo)),
    )

    if (originalRoute) {
      this.addTranslatedRoute({
        ...originalRoute,
        path: translatedPath.startsWith('/')
          ? translatedPath.slice(1)
          : translatedPath,
      })
      return
    }

    if (this.registerParamRoute(translatedPath, originalPath)) return

    // This one can redirect to the original URL, which has to stay encoded.
    await this.registerNestedRoute(translatedPath, originalUrl)
  }

  private addTranslatedRoute(route: Route): void {
    translatedRoutes.add(route)
    this.router.config.unshift(route)
  }

  /** Registers `usuarios/:id` for a URL such as `/usuarios/42` that belongs to `users/:id`. */
  private registerParamRoute(
    translatedPath: string,
    originalPath: string,
  ): boolean {
    const original = originalPath.split('/').filter(Boolean)
    const translated = translatedPath.split('/').filter(Boolean)

    const route = this.router.config.find(({ path }) => {
      const pattern = path?.split('/') ?? []
      return (
        path?.includes(':') &&
        !pattern[0].startsWith(':') &&
        pattern.length === original.length &&
        pattern.every((part, i) => part.startsWith(':') || part === original[i])
      )
    })
    if (!route?.path) return false

    // Aligned from the end: the translated URL can carry a language prefix.
    const pattern = route.path.split('/')
    const offset = translated.length - pattern.length
    const path = translated
      .map((part, i) =>
        pattern[i - offset]?.startsWith(':') ? pattern[i - offset] : part,
      )
      .join('/')

    this.addTranslatedRoute({ ...route, path })
    return true
  }

  /* istanbul ignore next - SSR nested route registration - difficult to test in browser environment */
  private async registerNestedRoute(
    translatedPath: string,
    originalPath: string,
  ): Promise<void> {
    const pathParts = originalPath.split('/')
    if (pathParts.length < 2) return

    const basePath = pathParts[0]
    const baseRoute = this.router.config.find(
      (route) => route.path === basePath && route.loadChildren,
    )

    if (!baseRoute) return

    const dynamicPath = this.buildDynamicPath(translatedPath, originalPath)

    if (this.router.config.some((route) => route.path === dynamicPath)) return

    const translatedRoute = await this.createRouteWithFallback(
      dynamicPath,
      originalPath,
      baseRoute,
    )

    this.addTranslatedRoute(translatedRoute)
  }

  /* istanbul ignore next - Dynamic path building for SSR routes */
  private buildDynamicPath(
    translatedPath: string,
    originalPath: string,
  ): string {
    const translatedParts = (
      translatedPath.startsWith('/') ? translatedPath.slice(1) : translatedPath
    ).split('/')
    const originalParts = originalPath.split('/')

    return translatedParts
      .map((part, i) =>
        i < originalParts.length && originalParts[i].startsWith(':')
          ? originalParts[i]
          : part,
      )
      .join('/')
  }

  /* istanbul ignore next - Route creation with lazy loading fallback */
  private async createRouteWithFallback(
    dynamicPath: string,
    originalPath: string,
    baseRoute: Route,
  ): Promise<Route> {
    try {
      const loadChildren = baseRoute.loadChildren
      if (!loadChildren) {
        return { path: dynamicPath, loadChildren: baseRoute.loadChildren }
      }
      const lazyRoutes = await this.loadLazyRoutes(loadChildren)
      return lazyRoutes?.length
        ? {
            path: dynamicPath,
            redirectTo: originalPath,
            pathMatch: 'full' as const,
          }
        : { path: dynamicPath, loadChildren: baseRoute.loadChildren }
    } catch {
      return { path: dynamicPath, loadChildren: baseRoute.loadChildren }
    }
  }

  /* istanbul ignore next - Lazy route loading with multiple module formats */
  private async loadLazyRoutes(
    loadChildren: LoadChildrenCallback,
  ): Promise<Route[] | null> {
    try {
      if (typeof loadChildren !== 'function') return null

      const result = await loadChildren()

      if (Array.isArray(result)) return result as Route[]

      if (result && typeof result === 'object') {
        const moduleResult = result as { default?: Route[] }
        if (Array.isArray(moduleResult.default)) return moduleResult.default

        const routesArray = Object.values(result).find(Array.isArray)
        return routesArray ? (routesArray as Route[]) : null
      }

      return null
    } catch {
      return null
    }
  }

  async initForSsr(): Promise<void> {
    await this.handleServerSideRouteTranslation()
    await this.checkConfigValueAndMakeTranslations()
  }

  /**
   * Browser bootstrap. Resolves the URL the app was opened on before the initial
   * navigation, so a translated link works without any stored state, then starts listening.
   */
  async initForBrowser(): Promise<void> {
    await this.resolveDirectUrl()
    this.init()
  }

  private async resolveDirectUrl(): Promise<void> {
    try {
      const url = this.location.path(true)
      const resolved = await this.helperService.resolveDirectUrl(url)
      if (!resolved) return

      const path = url.split(/[?#]/)[0]
      const queryAndFragment = url.slice(path.length)
      const target = resolved.originalPath.startsWith('/')
        ? resolved.originalPath
        : `/${resolved.originalPath}`
      this._directUrl = {
        path,
        target: target + queryAndFragment,
        language: resolved.language,
      }
    } catch (error) {
      // A failing translation loader must not stop the app from booting.
      /* istanbul ignore next */
      if (this.config.onError) {
        this.config.onError(error)
      } else {
        console.error('Error resolving the translated URL:', error)
      }
    }
  }

  init(): void {
    const wildcardIndex = this.router.config.findIndex(
      (route) => route.path === '**',
    )
    const lastRoute =
      wildcardIndex !== -1 && this.router.config.splice(wildcardIndex, 1)[0]

    this.router.events
      .pipe(
        filter(
          (event) =>
            event instanceof NavigationStart || event instanceof NavigationEnd,
        ),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe((event) => {
        /* istanbul ignore next */
        if (event instanceof NavigationStart) {
          this.handleNavigationStart(event, lastRoute || false)
        } else {
          // The server has to wait for the translation before it sends the page.
          const done = this.pendingTasks.add()
          this.checkConfigValueAndMakeTranslations()
            .finally(() => {
              done()
              this._initialTranslationDone = true
            })
            .catch((error) => {
              console.error('Error translating the routes:', error)
            })
        }
      })
  }

  /* istanbul ignore next - Navigation event handling with popstate */
  private handleNavigationStart(
    event: NavigationStart,
    lastRoute: Route | false,
  ): void {
    // Read once: the first read consumes the state the server transferred, so a second
    // read would fall through to storage, which is empty for a first-time visitor.
    const item = this.stateService.getItem<RoutePath[]>(lastRouteKey)
    const isInitial = event.id === 1
    // A stored mapping that points at itself says nothing, the URL is not an original route.
    const stored =
      event.navigationTrigger === 'popstate' || isInitial
        ? (item ?? []).find(
            (path) =>
              path.translatedPath === event.url &&
              path.originalPath !== path.translatedPath,
          )
        : undefined
    const target =
      stored?.originalPath ??
      (isInitial ? this.directUrlTarget(event.url) : null)

    if (target) {
      // This navigation replaces the one the browser started, hand over the app's `state`.
      const state = this.appState(event)
      this.router.navigateByUrl(target, {
        skipLocationChange: true,
        ...(state && { state }),
      })
    }

    this.restoreWildcardRoute(lastRoute)
  }

  /** The `state` the app navigated with, without the ids the router keeps next to it. */
  private appState(event: NavigationStart): Record<string, unknown> | null {
    const entries = Object.entries(event.restoredState ?? {}).filter(
      ([key]) => key !== 'navigationId' && !key.startsWith('ɵ'),
    )
    return entries.length ? Object.fromEntries(entries) : null
  }

  private directUrlTarget(url: string): string | null {
    return url.split(/[?#]/)[0] === this._directUrl?.path
      ? this._directUrl.target
      : null
  }

  private restoreWildcardRoute(lastRoute: Route | false): void {
    if (
      lastRoute &&
      lastRoute.path === '**' &&
      !this.router.config.some((r) => r.path === '**')
    ) {
      this.router.config.push(lastRoute)
    }
  }

  async checkConfigValueAndMakeTranslations(): Promise<void> {
    // Settle the language first: the route translation reads it, and switching it
    // from inside the translation would race whatever else uses it.
    const language = this._directUrl?.language ?? this._serverLanguage
    this._directUrl = null
    await this.helperService.ensureCorrectLanguage(language ?? undefined)

    await this.helperService.translateRoute()
    this._lastAppliedLang = this.translate.getCurrentLang()
    // Not awaited: it can load other languages, and nothing else depends on it. It handles its
    // own errors. On the server this also runs before there is a page.
    if (this.router.navigated) void this.seoLinks?.update()
  }

  /* istanbul ignore next - Language change handling with path restoration */
  private async handleLanguageChange(): Promise<void> {
    const translatedPaths: RoutePath[] = this.getTranslatedPaths()
    const lastTranslatedPath = translatedPaths.find(
      (path) => path.translatedPath === this.location.path(true),
    )
    if (lastTranslatedPath) {
      this.location.replaceState(
        lastTranslatedPath.originalPath,
        '',
        this.location.getState(),
      )
      this.stateService.removeItem(lastRouteKey)
    }
    await this.checkConfigValueAndMakeTranslations()
    await this.titleStrategy?.refresh()
    this._languageChange.next()
  }

  private getTranslatedPaths(): RoutePath[] {
    return this.stateService.getItem(lastRouteKey) ?? []
  }
}
