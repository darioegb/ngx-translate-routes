import { Injectable, Injector, inject, isDevMode } from '@angular/core'
import { Title } from '@angular/platform-browser'
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  TitleStrategy,
} from '@angular/router'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'
import { NgxTranslateRoutesHelperService } from './ngx-translate-routes-helper.service'

/**
 * Sets the page title from the translation `<titlePrefix>.<key>`, where the key is the route's
 * `title`. The v3 `data.title` is still read when a route has no `title`, but it is deprecated and
 * will be removed in v5. A route with `data.skipTranslation`, or whose key has no translation, keeps its title as written. Registered as Angular's `TitleStrategy`, so the router calls it on every
 * navigation; the library calls `refresh()` when the language changes.
 */
@Injectable()
export class NgxTranslateRoutesTitleStrategy extends TitleStrategy {
  // `Router` depends on `TitleStrategy`, so neither it nor the helper (which injects it) can be
  // injected up front without a circular dependency.
  private readonly injector = inject(Injector)
  private readonly title = inject(Title)
  private readonly config = inject(NGX_TRANSLATE_ROUTES_CONFIG)

  /** Only the latest request may set the title, a slow translation must not overwrite a newer one. */
  private _request = 0

  /** Routes already warned about, so the deprecation notice shows once per route. */
  private readonly _warned = new Set<string>()

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.apply(snapshot).catch((error: unknown) => this.handleError(error))
  }

  /** Translates the title of the current route again, e.g. after a language change. */
  refresh(): Promise<void> {
    return this.apply(this.injector.get(Router).routerState.snapshot)
  }

  private async apply(snapshot: RouterStateSnapshot): Promise<void> {
    const request = ++this._request
    const deepest = this.deepestChild(snapshot)
    const key = this.buildTitle(snapshot) || this.legacyTitle(deepest)
    if (!key) return

    if (deepest?.data['skipTranslation']) {
      this.title.setTitle(key)
      return
    }

    const helper = this.injector.get(NgxTranslateRoutesHelperService)
    await helper.ensureCorrectLanguage()

    const fullKey = `${this.config.titlePrefix}.${key}`
    const params = deepest?.params
    const text = await helper.getCachedTranslation(
      `${helper.currentLanguage}:${fullKey}:${JSON.stringify(params ?? {})}`,
      fullKey,
      params,
    )
    // A key with no translation comes back as itself: keep the title as the route wrote it.
    if (request === this._request) {
      this.title.setTitle(text === fullKey ? key : text)
    }
  }

  /** The v3 way of naming the title key, `data: { title }`. */
  private legacyTitle(
    route: ActivatedRouteSnapshot | null,
  ): string | undefined {
    const key = route?.data['title'] as string | undefined
    if (key && isDevMode() && !this._warned.has(key)) {
      this._warned.add(key)
      console.warn(
        `ngx-translate-routes: "data: { title: '${key}' }" is deprecated and will be removed in v5. ` +
          `Use "title: '${key}'" on the route instead.`,
      )
    }
    return key
  }

  private deepestChild(
    snapshot: RouterStateSnapshot,
  ): ActivatedRouteSnapshot | null {
    let child = snapshot.root.firstChild
    while (child?.firstChild) child = child.firstChild
    return child
  }

  private handleError(error: unknown): void {
    if (this.config.onError) {
      this.config.onError(error)
    } else {
      console.error('Error translating the page title:', error)
    }
  }
}
