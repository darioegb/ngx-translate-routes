import { Injectable, Injector, inject } from '@angular/core'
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
 * `data.title` or, when that is missing, its `title`. A route with `data.skipTranslation` keeps
 * its title as written. Registered as Angular's `TitleStrategy`, so the router calls it on every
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
    const key =
      (deepest?.data['title'] as string | undefined) ||
      this.buildTitle(snapshot)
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
    if (request === this._request) this.title.setTitle(text)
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
