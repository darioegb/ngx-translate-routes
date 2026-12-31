import { Injectable, inject, DOCUMENT } from '@angular/core'
import { TranslateService } from '@ngx-translate/core'
import { ActivatedRoute, Params, Router, UrlTree } from '@angular/router'
import { Location } from '@angular/common'
import { firstValueFrom } from 'rxjs'
import { RoutePath } from './ngx-translate-routes.interfaces'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'
import { lastRouteKey } from './ngx-translate-routes.constants'
import { NgxTranslateRoutesStateService } from './ngx-translate-routes-state.service'
import {
  decodeSegment,
  matchRoute,
  translatedRoutes,
} from './ngx-translate-routes.utils'

@Injectable({
  providedIn: 'root',
})
export class NgxTranslateRoutesHelperService {
  private readonly translate = inject(TranslateService)
  private readonly activatedRoute = inject(ActivatedRoute)
  private readonly config = inject(NGX_TRANSLATE_ROUTES_CONFIG)
  private readonly location = inject(Location)
  private readonly router = inject(Router)
  private readonly stateService = inject(NgxTranslateRoutesStateService)
  private readonly document = inject(DOCUMENT)

  private readonly _translationCache = new Map<string, Promise<string>>()
  private readonly _computedConfig = {
    routePrefixDot: `${this.config.routePrefix}.`,
  }

  private get routesWithoutWildcard() {
    return this.router.config.filter(
      (route) =>
        route.path && route.path !== '**' && !translatedRoutes.has(route),
    )
  }

  /**
   * The language being shown. Until the app picks one with `translate.use()` or `lang`,
   * ngx-translate has no current language and shows the fallback.
   */
  private get currentLang(): string | null {
    return this.translate.getCurrentLang() ?? this.fallbackLang
  }

  get currentLanguage(): string | null {
    return this.currentLang
  }

  private get fallbackLang(): string | null {
    return this.translate.getFallbackLang()
  }

  /**
   * `getLangs()` only lists the languages loaded so far (often just the fallback while
   * the app boots), so the configured ones are added to know about the rest.
   */
  private getAvailableLanguages(): string[] {
    return [
      ...new Set([
        ...this.translate.getLangs(),
        ...(this.config.availableLanguages ?? []),
      ]),
    ]
  }

  private getRouteTranslations(
    lang: string,
    routePrefix: string,
  ): Record<string, unknown> | undefined {
    const translations = this.translate.getTranslations(lang) as
      Record<string, unknown> | undefined
    const routes = translations?.[routePrefix]
    return routes && typeof routes === 'object'
      ? (routes as Record<string, unknown>)
      : undefined
  }

  clearTranslationCache(): void {
    this._translationCache.clear()
  }

  getCachedTranslation(
    cacheKey: string,
    key: string,
    params?: Params,
  ): Promise<string> {
    if (!this._translationCache.has(cacheKey)) {
      const translationPromise = firstValueFrom(
        this.translate.get(key, params),
      ).catch((error: unknown) => {
        // Don't cache failures - a transient error shouldn't reject every future lookup for this key.
        this._translationCache.delete(cacheKey)
        throw error
      })
      this._translationCache.set(cacheKey, translationPromise)
    }

    return this._translationCache.get(cacheKey)!
  }

  /**
   * Splits the language off the front of a URL. Only a first segment that is one of the
   * app's languages counts (`/es/...`, `/pt-BR/...`), so a route such as `/me/profile`
   * is left alone. `rest` has no query string or fragment and is `/` for a bare language.
   */
  private splitLanguage(url: string): {
    language: string | null
    rest: string
  } {
    const path = url.split(/[?#]/)[0]
    const first = path.split('/')[1] ?? ''
    const language = first
      ? this.getAvailableLanguages().find(
          (lang) => lang.toLowerCase() === first.toLowerCase(),
        )
      : undefined

    return language
      ? { language, rest: path.slice(first.length + 1) || '/' }
      : { language: null, rest: path }
  }

  private parseUrlSegments(url: string): string[] {
    return this.splitLanguage(url)
      .rest.split('/')
      .filter((s) => s.length > 0)
  }

  /**
   * Makes the current language match the URL before anything is translated with it.
   * `hint` is the language already resolved for a direct URL that carries no
   * language prefix (e.g. `/perfil`).
   */
  async ensureCorrectLanguage(hint?: string): Promise<void> {
    const currentUrl = (
      this.stateService.isServerSide()
        ? this.document.location?.pathname || ''
        : this.location.path()
    ).split('?')[0]
    const urlLanguage = this.splitLanguage(currentUrl).language

    let detectedLang: string | undefined

    /* istanbul ignore if */
    if (urlLanguage) {
      detectedLang = urlLanguage
    } else if (hint) {
      detectedLang = hint
      /* istanbul ignore else - SSR-specific branch difficult to test in browser environment */
    } else if (
      this.stateService.isServerSide() &&
      !this.config.enableLanguageInPath
    ) {
      detectedLang = await this.detectLanguageFromUrl(currentUrl)
    }

    /* istanbul ignore if - Language change handling is tested in integration tests */
    if (
      detectedLang &&
      this.getAvailableLanguages().includes(detectedLang) &&
      this.translate.getCurrentLang() !== detectedLang
    ) {
      await firstValueFrom(this.translate.use(detectedLang))
      this._translationCache.clear()
    }
  }

  private async detectLanguageFromUrl(
    url: string,
    onlyLanguage?: string,
  ): Promise<string | undefined> {
    if (!this.parseUrlSegments(url).length) return undefined

    const languages = onlyLanguage
      ? [onlyLanguage]
      : this.getAvailableLanguages()

    await this.loadMissingTranslations(languages)
    return this.findLanguage(url, languages)
  }

  /** The language a URL is translated to, among the given ones that are already loaded. */
  private findLanguage(url: string, languages: string[]): string | undefined {
    const segments = this.parseUrlSegments(url)
    const routePrefix = this.config.routePrefix || 'routes'

    const matches = languages.flatMap((lang) => {
      const translations = this.getRouteTranslations(lang, routePrefix)
      const match = translations && this.matchSegments(translations, segments)
      return match ? [{ lang, exact: match.exact }] : []
    })

    // Languages can share a first segment, one that also knows the next segment wins.
    return (matches.find(({ exact }) => exact) ?? matches[0])?.lang
  }

  private async loadMissingTranslations(languages: string[]): Promise<void> {
    // A language that loaded without a routes section simply has none to offer,
    // reloading it would not change that.
    const missingLangs = languages.filter(
      (lang) => !this.translate.getTranslations(lang),
    )
    if (missingLangs.length) {
      await Promise.all(
        missingLangs.map((lang) =>
          firstValueFrom(this.translate.reloadLang(lang)),
        ),
      )
    }
  }

  /**
   * Maps translated segments back to the original ones. `exact` is false when the first
   * segment belongs to a nested entry that has no translation for the second one, which
   * is then taken as written (a route param such as the `42` of `/tienda/42`).
   */
  private matchSegments(
    translations: Record<string, unknown>,
    segments: string[],
  ): { originalPath: string; exact: boolean } | null {
    // Only the comparison is decoded, a param value goes on exactly as it came in the URL.
    const [first, second] = segments.map(decodeSegment)
    const restFrom = (index: number) =>
      segments
        .slice(index)
        .map((segment) => this.originalSegment(translations, segment))
    let partial: string | null = null

    for (const [key, value] of Object.entries(translations)) {
      if (value === first) {
        return { originalPath: [key, ...restFrom(1)].join('/'), exact: true }
      }
      if (!value || typeof value !== 'object') continue

      const nested = value as Record<string, unknown>
      if (nested['root'] !== first) continue
      if (!second) return { originalPath: key, exact: true }

      const child = Object.keys(nested).find(
        (childKey) =>
          childKey !== 'root' &&
          childKey !== 'params' &&
          nested[childKey] === second,
      )
      if (child) {
        return {
          originalPath: [key, child, ...restFrom(2)].join('/'),
          exact: true,
        }
      }
      partial ??= [key, ...restFrom(1)].join('/')
    }

    return partial === null ? null : { originalPath: partial, exact: false }
  }

  /** Undoes the translation of a single segment. One with no translation is kept, like a param value. */
  private originalSegment(
    translations: Record<string, unknown>,
    segment: string,
  ): string {
    const text = decodeSegment(segment)
    const entry = Object.entries(translations).find(
      ([, value]) =>
        value === text ||
        (!!value &&
          typeof value === 'object' &&
          (value as Record<string, unknown>)['root'] === text),
    )
    return entry ? entry[0] : segment
  }

  /**
   * Resolves a URL that was opened directly (shared link, new tab, reload without
   * stored state) back to the route it belongs to. Handles `/en/profile`, `/es/perfil`
   * and `/perfil`. Returns `null` when the URL already is an original route or is unknown.
   * `originalPath` has no leading slash, except for the root which is `/`.
   */
  async resolveDirectUrl(
    pathname: string,
  ): Promise<{ originalPath: string; language: string | null } | null> {
    const { language: prefix, rest } = this.splitLanguage(pathname)
    const hasPrefix = prefix !== null
    const firstSegment = decodeSegment(rest.split('/')[1] ?? '')

    if (!firstSegment) {
      return hasPrefix ? { originalPath: '/', language: prefix } : null
    }

    if (this.isKnownRoute(firstSegment)) {
      return hasPrefix
        ? { originalPath: rest.slice(1), language: prefix }
        : null
    }

    // The prefix says which language to look in: several can share a translation (inicio).
    return this.detectLanguageFromTranslatedUrl(rest, prefix ?? undefined)
  }

  private isKnownRoute(firstSegment: string): boolean {
    return this.routesWithoutWildcard.some((route) => {
      const routeSegment = route.path!.split('/')[0]
      return routeSegment === firstSegment || routeSegment.startsWith(':')
    })
  }

  async detectLanguageFromTranslatedUrl(
    url: string,
    onlyLanguage?: string,
  ): Promise<{ originalPath: string; language: string } | null> {
    const language = await this.detectLanguageFromUrl(url, onlyLanguage)
    return language ? this.originalRoute(url, language) : null
  }

  /** Undoes the translation of a URL. The language has to be loaded. */
  private originalRoute(
    url: string,
    language: string,
  ): { originalPath: string; language: string } | null {
    const routePrefix = this.config.routePrefix || 'routes'
    const match = this.matchSegments(
      this.getRouteTranslations(language, routePrefix) ?? {},
      this.parseUrlSegments(url),
    )
    if (!match) return null

    return {
      originalPath: this.keepParamValues(
        match.originalPath,
        this.parseUrlSegments(url),
      ),
      language,
    }
  }

  /** A param value can read like a translation, it goes back to what the URL says. */
  private keepParamValues(originalPath: string, segments: string[]): string {
    const original = originalPath.split('/')
    const isParam = matchRoute(this.router.config, original)?.params
    return original
      .map((segment, i) => (isParam?.[i] ? segments[i] : segment))
      .join('/')
  }

  /** Positions of the current URL that are values of route params. */
  private currentParamPositions(): Set<number> {
    const positions = new Set<number>()
    let route = this.router.routerState?.snapshot.root
    let offset = 0

    while (route) {
      const pattern = route.routeConfig?.path?.split('/') ?? []
      const length = route.url?.length ?? 0
      for (let i = 0; i < length; i++) {
        if (pattern[i]?.startsWith(':')) positions.add(offset + i)
      }
      offset += length
      route = route.children.find((child) => child.outlet === 'primary')!
    }
    return positions
  }

  async translateRoute(): Promise<void> {
    try {
      if (this.isTranslationSkipped()) return

      const isSSR = this.stateService.isServerSide()
      /* istanbul ignore next */
      if (isSSR && !this.config.enableSsrRouteTranslation) return

      const result = await this.processRouteTranslation()
      /* istanbul ignore next */
      if (!result) return

      /* istanbul ignore next */
      if (isSSR) {
        this.stateService.setItem(lastRouteKey, [
          { originalPath: result.originalPath, translatedPath: result.newPath },
        ])
      } else {
        this.updateLocationIfChanged(
          result.routeUrl,
          result.queryParams,
          result.fragment,
        )
      }
    } catch (error) {
      /* istanbul ignore next */
      if (this.config.onError) {
        this.config.onError(error)
      } else {
        console.error('Error translating route:', error)
      }
    }
  }

  private async processRouteTranslation(): Promise<{
    routeUrl: string
    queryParams: Params
    fragment: string | undefined
    originalPath: string
    newPath: string
  } | null> {
    const urlTree = this.router.parseUrl(this.router.url)
    const subPaths = urlTree?.root?.children['primary']?.segments?.map(
      (segment) => segment.path,
    )

    /* istanbul ignore next */
    if (!subPaths?.length) return null

    const queryParams = urlTree?.queryParams ?? {}
    const fragment = urlTree?.fragment ?? undefined

    const translated = await this.translateSegments(
      subPaths,
      queryParams,
      this.currentLang,
      this.currentParamPositions(),
      (key) => this.getTranslatedPath(key),
    )
    const translatedQueryParams = translated.queryParams
    let { routeUrl } = translated

    if (
      this.currentLang &&
      this.shouldAddLanguageToPath(this.currentLang) &&
      !this.splitLanguage(this.router.url).language
    ) {
      routeUrl = `/${this.currentLang}${routeUrl}`
    }

    const originalPath = this.router
      .createUrlTree([], { queryParams: urlTree.queryParams, fragment })
      .toString()
    const newPath = this.router
      .createUrlTree([routeUrl], {
        queryParams: translatedQueryParams,
        fragment,
      })
      .toString()

    return {
      routeUrl,
      queryParams: translatedQueryParams,
      fragment,
      originalPath,
      newPath,
    }
  }

  /**
   * The URL the library would write for a route of the app in another language, without
   * changing the current one.
   */
  async translateUrl(url: string, lang: string): Promise<string> {
    if (!this.getAvailableLanguages().includes(lang)) {
      throw new Error(
        `ngx-translate-routes: "${lang}" is not one of the available languages.`,
      )
    }
    await this.loadMissingTranslations(
      [lang, this.fallbackLang].filter((l): l is string => !!l),
    )

    const path = url.split(/[?#]/)[0]
    // The URL can already be a translated one, such as `location.path()`.
    const resolved = await this.resolveDirectUrl(path)
    const original = resolved?.originalPath ?? this.splitLanguage(path).rest
    const urlTree = this.router.parseUrl(
      `/${original.replace(/^\//, '')}${url.slice(path.length)}`,
    )
    const segments = this.primarySegments(urlTree)
    const { queryParams } = urlTree
    const fragment = urlTree.fragment ?? undefined

    // The current page is known in full, lazy routes included. Others go by the config.
    const isCurrent =
      segments.join('/') ===
      this.primarySegments(this.router.parseUrl(this.router.url)).join('/')
    const match = matchRoute(this.router.config, segments)
    const route =
      match?.route ?? this.router.config.find(({ path }) => path === '**')
    const isSkipped = isCurrent
      ? this.isTranslationSkipped()
      : route?.data?.['skipTranslation'] === true

    if (isSkipped) {
      return this.router
        .createUrlTree([`/${segments.join('/')}`], { queryParams, fragment })
        .toString()
    }

    const paramPositions = isCurrent
      ? this.currentParamPositions()
      : new Set(match?.params.flatMap((isParam, i) => (isParam ? [i] : [])))
    const translated = await this.translateSegments(
      segments,
      queryParams,
      lang,
      paramPositions,
      async (key) => this.lookUpTranslation(lang, key),
    )
    const prefix = this.shouldAddLanguageToPath(lang) ? `/${lang}` : ''

    return this.router
      .createUrlTree([`${prefix}${translated.routeUrl}` || '/'], {
        queryParams: translated.queryParams,
        fragment,
      })
      .toString()
  }

  /**
   * The opposite of `translateUrl()`. It cannot wait for a translation, so it only knows the
   * languages loaded so far. A path with no translation is kept, without its language.
   */
  getOriginalUrl(url: string): string {
    const path = url.split(/[?#]/)[0]
    const { language: prefix, rest } = this.splitLanguage(path)
    const first = decodeSegment(rest.split('/')[1] ?? '')

    let resolved: ReturnType<typeof this.originalRoute> = null
    if (first && (prefix || !this.isKnownRoute(first))) {
      const language = this.findLanguage(
        rest,
        prefix ? [prefix] : this.getAvailableLanguages(),
      )
      resolved = language ? this.originalRoute(rest, language) : null
    }

    const original = resolved?.originalPath ?? rest
    const urlTree = this.router.parseUrl(
      `/${original.replace(/^\//, '')}${url.slice(path.length)}`,
    )
    urlTree.queryParams = this.originalQueryParams(
      urlTree,
      resolved?.language ?? prefix ?? this.currentLang,
    )
    return urlTree.toString()
  }

  /** Undoes the translation of the query param names. One with no translation is kept. */
  private originalQueryParams(urlTree: UrlTree, lang: string | null): Params {
    const { queryParams } = urlTree
    const paramsSuffix = this.config.routeSuffixesWithQueryParams?.params
    const route = this.primarySegments(urlTree).at(-1)
    if (
      !lang ||
      !route ||
      !paramsSuffix ||
      !this.shouldTranslateQueryParams(queryParams, lang)
    ) {
      return queryParams
    }

    const entry = this.getRouteTranslations(lang, this.config.routePrefix)?.[
      route
    ] as Record<string, unknown> | undefined
    const names = Object.entries(entry?.[paramsSuffix] ?? {})
    return Object.fromEntries(
      Object.entries(queryParams).map(([name, value]) => [
        names.find(([, translated]) => translated === name)?.[0] ?? name,
        value,
      ]),
    )
  }

  private primarySegments(urlTree: UrlTree): string[] {
    return (
      urlTree.root.children['primary']?.segments.map(({ path }) => path) ?? []
    )
  }

  /** `translate.get()` for a route key, in a language that may not be the current one. */
  private lookUpTranslation(lang: string, key: string): string {
    for (const language of [lang, ...this.translate.getFallbackLangs()]) {
      let value: unknown = this.getRouteTranslations(
        language,
        this.config.routePrefix,
      )
      for (const part of key.split('.')) {
        value = (value as Record<string, unknown> | undefined)?.[part]
      }
      if (value !== undefined) return value as string
    }
    return `${this._computedConfig.routePrefixDot}${key}`
  }

  /** Translates the path, without the language prefix, and the query param names. */
  private async translateSegments(
    subPaths: string[],
    queryParams: Params,
    lang: string | null,
    paramPositions: Set<number>,
    translateKey: (key: string) => Promise<string>,
  ): Promise<{ routeUrl: string; queryParams: Params }> {
    const { routeTranslationStrategy, routesUsingStrategy } = this.config
    const needsQueryTranslation = this.shouldTranslateQueryParams(
      queryParams,
      lang,
    )

    const translatedPaths = await Promise.all(
      subPaths.map(async (subPath, index) => {
        // The value of a param is data, not part of the route.
        if (paramPositions.has(index)) return subPath

        /* istanbul ignore next */
        if (
          routeTranslationStrategy &&
          routesUsingStrategy?.includes(subPath)
        ) {
          return routeTranslationStrategy(subPath)
        }
        const pathKey = needsQueryTranslation
          ? `${subPath}.${this.config.routeSuffixesWithQueryParams?.route}`
          : subPath
        let translated = await translateKey(pathKey)
        // A route with a plain translation has no `root` entry to look in.
        if (
          needsQueryTranslation &&
          translated.startsWith?.(this._computedConfig.routePrefixDot)
        ) {
          translated = await translateKey(subPath)
        }
        // Read after the line above, which waits for the language to be loaded.
        const nested =
          index === 1
            ? this.nestedTranslation(lang, subPaths[0], subPath)
            : undefined
        return nested ?? translated
      }),
    )

    const routeUrl = translatedPaths.reduce((acc, translatedPath, index) => {
      const segment =
        typeof translatedPath === 'string'
          ? translatedPath
          : (translatedPath['root'] ?? subPaths[index])
      const originalSegment = subPaths[index]
      const routePrefix = this.config.routePrefix
      const finalSegment =
        routePrefix && segment.startsWith(routePrefix)
          ? originalSegment
          : segment
      /* istanbul ignore next */
      return originalSegment.length > 0 ? `${acc}/${finalSegment}` : acc
    }, '')

    return {
      routeUrl,
      queryParams: needsQueryTranslation
        ? await this.translateQueryParams(
            queryParams,
            subPaths.at(-1)!,
            translateKey,
          )
        : queryParams,
    }
  }

  /** The translation a route gives its own child: `routes.users.profile`. */
  private nestedTranslation(
    lang: string | null,
    parent: string,
    child: string,
  ): string | undefined {
    if (!lang || child === 'root' || child === 'params') return undefined

    const entry = this.getRouteTranslations(lang, this.config.routePrefix)?.[
      parent
    ]
    const value = (entry as Record<string, unknown> | undefined)?.[child]
    return typeof value === 'string' ? value : undefined
  }

  private shouldTranslateQueryParams(
    queryParams: Params,
    lang: string | null = this.currentLang,
  ): boolean {
    return (
      Object.keys(queryParams).length > 0 &&
      this.config.enableQueryParamsTranslate === true &&
      lang !== this.fallbackLang
    )
  }

  private shouldAddLanguageToPath(
    lang: string | null = this.currentLang,
  ): boolean {
    const { enableLanguageInPath, includeDefaultLanguageInPath } = this.config
    return (
      enableLanguageInPath === true &&
      (lang !== this.fallbackLang || includeDefaultLanguageInPath === true)
    )
  }

  /** True when the current route opts out with `data: { skipTranslation: true }`. */
  private isTranslationSkipped(): boolean {
    let child = this.activatedRoute.firstChild
    while (child?.firstChild) child = child.firstChild

    return child?.snapshot?.data['skipTranslation'] === true
  }

  private async getTranslatedPath(subPath: string): Promise<string> {
    const cacheKey = `${this.currentLang}:${this._computedConfig.routePrefixDot}${subPath}`
    return this.getCachedTranslation(
      cacheKey,
      `${this._computedConfig.routePrefixDot}${subPath}`,
    )
  }

  private async translateQueryParams(
    queryParams: Params,
    path: string,
    translateKey: (key: string) => Promise<string>,
  ): Promise<Params> {
    const paramsSuffix = this.config.routeSuffixesWithQueryParams?.params
    /* istanbul ignore next */
    if (!paramsSuffix) return queryParams

    const translatedQueryParams: Params = {}
    const keys = Object.keys(queryParams)

    await Promise.all(
      keys.map(async (key) => {
        const translatedKey = await translateKey(
          `${path}.${paramsSuffix}.${key}`,
        )
        // With no translation the lookup gives back the full key, the name stays as it was.
        const isMissing = translatedKey.startsWith(
          this._computedConfig.routePrefixDot,
        )
        translatedQueryParams[isMissing ? key : translatedKey] =
          queryParams[key]
      }),
    )

    return translatedQueryParams
  }

  private updateLocationIfChanged(
    newRouteUrl: string,
    queryParams?: Params,
    fragment?: string,
  ): void {
    const currentPathWithParams = this.router
      .createUrlTree([], {
        queryParams: this.router.parseUrl(this.location.path()).queryParams,
        fragment,
      })
      .toString()

    const newPathWithParams = this.router
      .createUrlTree([newRouteUrl], { queryParams, fragment })
      .toString()

    const translatedPaths: RoutePath[] =
      this.stateService.getItem(lastRouteKey) ?? []
    const index = translatedPaths.findIndex(
      (path) => path.originalPath === currentPathWithParams,
    )

    // The latest visit goes last, the oldest entries are the ones dropped when storage is full.
    if (index >= 0) translatedPaths.splice(index, 1)
    translatedPaths.push({
      originalPath: currentPathWithParams,
      translatedPath: newPathWithParams,
    })

    /* istanbul ignore next */
    if (this.stateService.isClientSide()) {
      // Without the state, the router loses `navigationId` and the app its own `state`.
      this.location.replaceState(
        newPathWithParams,
        '',
        this.location.getState(),
      )
    }

    this.stateService.setItem(lastRouteKey, translatedPaths)
  }
}
