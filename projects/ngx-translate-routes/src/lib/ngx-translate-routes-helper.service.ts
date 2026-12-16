import { Injectable, inject, DOCUMENT } from '@angular/core'
import { TranslateService } from '@ngx-translate/core'
import { Title } from '@angular/platform-browser'
import { ActivatedRoute, Params, Router } from '@angular/router'
import { Location } from '@angular/common'
import { firstValueFrom } from 'rxjs'
import { RoutePath } from './ngx-translate-routes.interfaces'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'
import { lastRouteKey } from './ngx-translate-routes.constants'
import { NgxTranslateRoutesStateService } from './ngx-translate-routes-state.service'

@Injectable({
  providedIn: 'root',
})
export class NgxTranslateRoutesHelperService {
  private readonly translate = inject(TranslateService)
  private readonly title = inject(Title)
  private readonly activatedRoute = inject(ActivatedRoute)
  private readonly config = inject(NGX_TRANSLATE_ROUTES_CONFIG)
  private readonly location = inject(Location)
  private readonly router = inject(Router)
  private readonly stateService = inject(NgxTranslateRoutesStateService)
  private readonly document = inject(DOCUMENT)

  private readonly _translationCache = new Map<string, Promise<string>>()
  private readonly _computedConfig = {
    routePrefixDot: `${this.config.routePrefix}.`,
    titlePrefixDot: `${this.config.titlePrefix}.`,
  }

  private get routesWithoutWildcard() {
    return this.router.config.filter(
      (route) => route.path && route.path !== '**',
    )
  }

  private get currentLang(): string | null {
    return this.translate.getCurrentLang()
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

  private getCachedTranslation(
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
   * is left alone. `rest` has no query string and is `/` for a bare language.
   */
  private splitLanguage(url: string): {
    language: string | null
    rest: string
  } {
    const path = url.split('?')[0]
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

  async translateTitle(): Promise<void> {
    const { skipTranslation, routeTitle, params } = this.getDeepestChildRoute()
    let appTitle: string

    /* istanbul ignore next */
    if (skipTranslation) {
      appTitle = routeTitle!
    } else if (routeTitle) {
      await this.ensureCorrectLanguage()

      const cacheKey = `${this.currentLang}:${this._computedConfig.titlePrefixDot}${routeTitle}`
      appTitle = await this.getCachedTranslation(
        cacheKey,
        `${this._computedConfig.titlePrefixDot}${routeTitle}`,
        params,
      )
    } else {
      /* istanbul ignore next */
      appTitle = this.title.getTitle()
    }
    this.title.setTitle(appTitle)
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
      this.currentLang !== detectedLang
    ) {
      await firstValueFrom(this.translate.use(detectedLang))
      this._translationCache.clear()
    }
  }

  /* istanbul ignore next - Complex SSR language detection with nested loops - difficult to test all branches in browser environment */
  private async detectLanguageFromUrl(
    url: string,
    onlyLanguage?: string,
  ): Promise<string | undefined> {
    const urlSegments = this.parseUrlSegments(url)
    if (!urlSegments.length) return undefined

    const routePrefix = this.config.routePrefix || 'routes'
    const languages = onlyLanguage
      ? [onlyLanguage]
      : this.getAvailableLanguages()
    const [firstSegment, secondSegment] = urlSegments

    await this.loadMissingTranslations(languages)

    for (const lang of languages) {
      const translations = this.getRouteTranslations(lang, routePrefix)
      if (!translations) continue

      const matchedLang = this.findLanguageMatch(
        translations,
        firstSegment,
        secondSegment,
        urlSegments.length,
      )
      if (matchedLang) return lang
    }

    return undefined
  }

  /* istanbul ignore next */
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

  /* istanbul ignore next */
  private findLanguageMatch(
    translations: Record<string, unknown>,
    firstSegment: string,
    secondSegment: string,
    urlSegmentCount: number,
  ): boolean {
    for (const key in translations) {
      const value = translations[key]

      if (value === firstSegment) return true

      if (value && typeof value === 'object') {
        const matchFound = this.checkNestedTranslation(
          value as Record<string, unknown>,
          firstSegment,
          secondSegment,
          urlSegmentCount,
        )
        if (matchFound) return true
      }
    }
    return false
  }

  /* istanbul ignore next */
  private checkNestedTranslation(
    obj: Record<string, unknown>,
    firstSegment: string,
    secondSegment: string,
    urlSegmentCount: number,
  ): boolean {
    if (obj['root'] !== firstSegment) return false

    if (urlSegmentCount === 1 || !secondSegment) return true

    for (const childKey in obj) {
      if (
        childKey !== 'root' &&
        childKey !== 'params' &&
        obj[childKey] === secondSegment
      ) {
        return true
      }
    }
    return false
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
    const firstSegment = rest.split('/')[1]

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

  /* istanbul ignore next - Complex SSR translation detection - difficult to test all branches in browser environment */
  async detectLanguageFromTranslatedUrl(
    url: string,
    onlyLanguage?: string,
  ): Promise<{ originalPath: string; language: string } | null> {
    const lang = await this.detectLanguageFromUrl(url, onlyLanguage)
    if (!lang) return null

    const urlSegments = this.parseUrlSegments(url)
    const routePrefix = this.config.routePrefix || 'routes'
    const translations = this.getRouteTranslations(lang, routePrefix) ?? {}
    const [firstSegment, secondSegment] = urlSegments

    return this.findOriginalPath(
      translations,
      urlSegments,
      firstSegment,
      secondSegment,
      lang,
    )
  }

  /* istanbul ignore next */
  private findOriginalPath(
    translations: Record<string, unknown>,
    urlSegments: string[],
    firstSegment: string,
    secondSegment: string,
    lang: string,
  ): { originalPath: string; language: string } | null {
    for (const key in translations) {
      const value = translations[key]

      if (value === firstSegment) {
        return { originalPath: key, language: lang }
      }

      if (value && typeof value === 'object') {
        const result = this.findNestedOriginalPath(
          value as Record<string, unknown>,
          key,
          urlSegments,
          firstSegment,
          secondSegment,
          lang,
        )
        if (result) return result
      }
    }

    return null
  }

  /* istanbul ignore next */
  private findNestedOriginalPath(
    obj: Record<string, unknown>,
    key: string,
    urlSegments: string[],
    firstSegment: string,
    secondSegment: string,
    lang: string,
  ): { originalPath: string; language: string } | null {
    if (obj['root'] !== firstSegment) return null

    if (urlSegments.length === 1) {
      return { originalPath: key, language: lang }
    }

    for (const childKey in obj) {
      if (
        childKey !== 'root' &&
        childKey !== 'params' &&
        obj[childKey] === secondSegment
      ) {
        const remainingPath = urlSegments.slice(2).join('/')
        return {
          originalPath: remainingPath
            ? `${key}/${childKey}/${remainingPath}`
            : `${key}/${childKey}`,
          language: lang,
        }
      }
    }

    return null
  }

  async translateRoute(): Promise<void> {
    try {
      const { skipTranslation } = this.getDeepestChildRoute()
      if (skipTranslation) return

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
        this.updateLocationIfChanged(result.routeUrl, result.queryParams)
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
    originalPath: string
    newPath: string
  } | null> {
    const urlTree = this.router.parseUrl(this.router.url)
    const subPaths = urlTree?.root?.children['primary']?.segments?.map(
      (segment) => segment.path,
    )

    /* istanbul ignore next */
    if (!subPaths?.length) return null

    const { routeTranslationStrategy, routesUsingStrategy } = this.config
    const queryParams = urlTree?.queryParams ?? {}
    const needsQueryTranslation = this.shouldTranslateQueryParams(queryParams)

    const translatedPaths = await Promise.all(
      subPaths.map(async (subPath) => {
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
        return this.getTranslatedPath(pathKey)
      }),
    )

    let routeUrl = translatedPaths.reduce((acc, translatedPath, index) => {
      const segment =
        typeof translatedPath === 'string'
          ? translatedPath
          : translatedPath['root']
      const originalSegment = subPaths[index]
      const routePrefix = this.config.routePrefix
      const finalSegment =
        routePrefix && segment.startsWith(routePrefix)
          ? originalSegment
          : segment
      /* istanbul ignore next */
      return originalSegment.length > 0 ? `${acc}/${finalSegment}` : acc
    }, '')

    /* istanbul ignore if */
    if (this.shouldAddLanguageToPath()) {
      /* istanbul ignore if */
      if (this.currentLang) {
        routeUrl = this.splitLanguage(this.router.url).language
          ? routeUrl
          : `/${this.currentLang}${routeUrl}`
      }
    }

    const translatedQueryParams = needsQueryTranslation
      ? await this.translateQueryParams(
          queryParams,
          subPaths[subPaths.length - 1],
        )
      : queryParams

    const originalPath = this.router
      .createUrlTree([], { queryParams: urlTree.queryParams })
      .toString()
    const newPath = this.router
      .createUrlTree([routeUrl], { queryParams: translatedQueryParams })
      .toString()

    return {
      routeUrl,
      queryParams: translatedQueryParams,
      originalPath,
      newPath,
    }
  }

  private shouldTranslateQueryParams(queryParams: Params): boolean {
    return (
      Object.keys(queryParams).length > 0 &&
      this.config.enableQueryParamsTranslate === true &&
      this.currentLang !== this.fallbackLang
    )
  }

  private shouldAddLanguageToPath(): boolean {
    const { enableLanguageInPath, includeDefaultLanguageInPath } = this.config
    return (
      enableLanguageInPath === true &&
      (this.currentLang !== this.fallbackLang ||
        includeDefaultLanguageInPath === true)
    )
  }

  private getDeepestChildRoute(): {
    skipTranslation: boolean
    routeTitle?: string
    params?: Params
  } {
    let child = this.activatedRoute.firstChild
    while (child?.firstChild) child = child.firstChild

    /* istanbul ignore next */
    if (!child?.snapshot) return { skipTranslation: false }

    const { title: dataTitle, skipTranslation = false } = child.snapshot.data
    const routeTitle =
      dataTitle || child.snapshot.title || child.snapshot.routeConfig?.title
    let params = child.snapshot.params

    /* istanbul ignore next */
    if (
      this.stateService.isServerSide() &&
      Object.keys(params || {}).length === 0
    ) {
      params = this.extractParamsFromUrl(routeTitle)
    }

    return { skipTranslation, routeTitle, params }
  }

  private extractParamsFromUrl(routeTitle?: string): Params {
    /* istanbul ignore next */
    if (!routeTitle) return {}
    return this.matchUrlToRoutePattern(this.getCleanUrl())
  }

  private getCleanUrl(): string {
    const url = this.stateService.isServerSide()
      ? this.document.location?.pathname || ''
      : this.router.url

    return this.splitLanguage(url).rest
  }

  /* istanbul ignore next - Complex URL pattern matching with multiple branches - difficult to test exhaustively */
  private matchUrlToRoutePattern(url: string): Params {
    const urlSegments = url.split('/').filter((segment) => segment.length > 0)
    const segmentCount = urlSegments.length

    for (const route of this.routesWithoutWildcard) {
      if (!route.path) continue

      const routeSegments = route.path
        .split('/')
        .filter((segment) => segment.length > 0)

      if (routeSegments.length !== segmentCount) continue

      const routeParams: Params = {}
      let i = 0

      for (; i < segmentCount; i++) {
        const routeSegment = routeSegments[i]
        const urlSegment = urlSegments[i]

        if (routeSegment.startsWith(':')) {
          routeParams[routeSegment.substring(1)] = urlSegment
        } else if (routeSegment !== urlSegment) {
          break
        }
      }

      if (i === segmentCount) return routeParams
    }

    return {}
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
  ): Promise<Params> {
    const paramsSuffix = this.config.routeSuffixesWithQueryParams?.params
    /* istanbul ignore next */
    if (!paramsSuffix) return queryParams

    const translatedQueryParams: Params = {}
    const keys = Object.keys(queryParams)

    await Promise.all(
      keys.map(async (key) => {
        const translatedKey = await this.getTranslatedPath(
          `${path}.${paramsSuffix}.${key}`,
        )
        translatedQueryParams[translatedKey] = queryParams[key]
      }),
    )

    return translatedQueryParams
  }

  private updateLocationIfChanged(
    newRouteUrl: string,
    queryParams?: Params,
  ): void {
    const currentPathWithParams = this.router
      .createUrlTree([], {
        queryParams: this.router.parseUrl(this.location.path()).queryParams,
      })
      .toString()

    const newPathWithParams = this.router
      .createUrlTree([newRouteUrl], { queryParams })
      .toString()

    const translatedPaths: RoutePath[] =
      this.stateService.getItem(lastRouteKey) ?? []
    const index = translatedPaths.findIndex(
      (path) => path.originalPath === currentPathWithParams,
    )

    /* istanbul ignore next */
    if (index >= 0) {
      translatedPaths[index].translatedPath = newPathWithParams
    } else {
      translatedPaths.push({
        originalPath: currentPathWithParams,
        translatedPath: newPathWithParams,
      })
    }

    /* istanbul ignore next */
    if (this.stateService.isClientSide()) {
      this.location.replaceState(newPathWithParams)
    }

    this.stateService.setItem(lastRouteKey, translatedPaths)
  }
}
