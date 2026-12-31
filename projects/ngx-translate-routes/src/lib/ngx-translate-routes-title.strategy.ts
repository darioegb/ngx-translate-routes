import { Injectable, Injector, inject } from '@angular/core'
import { Title } from '@angular/platform-browser'
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  TitleStrategy,
} from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { firstValueFrom } from 'rxjs'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'

/**
 * Sets the page title from the translation `<titlePrefix>.<key>`, where the key is the route's
 * `title`. A route with `data.skipTranslation`, or whose key has no translation, keeps its title as
 * written. Registered as Angular's `TitleStrategy`, so the router calls it on every navigation; the library calls `refresh()` when the language changes.
 */
@Injectable()
export class NgxTranslateRoutesTitleStrategy extends TitleStrategy {
  // `Router` depends on `TitleStrategy`, and a translation loader can depend on `Router`, so
  // injecting them up front could be a circular dependency.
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
    const key = this.buildTitle(snapshot)
    if (!key) return

    if (deepest?.data['skipTranslation']) {
      this.title.setTitle(key)
      return
    }

    const fullKey = `${this.config.titlePrefix}.${key}`
    const text: string = await firstValueFrom(
      this.injector.get(TranslateService).get(fullKey, deepest?.params),
    )
    // A key with no translation comes back as itself: keep the title as the route wrote it.
    if (request === this._request) {
      this.title.setTitle(text === fullKey ? key : text)
    }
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
