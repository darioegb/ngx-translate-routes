import {
  EnvironmentInjector,
  Injectable,
  inject,
  runInInjectionContext,
} from '@angular/core'
import { Route } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { firstValueFrom, isObservable } from 'rxjs'
import {
  NgxTranslateRoutesUrlSerializer,
  ResolvedUrl,
} from './ngx-translate-routes-url-serializer'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'

/**
 * Loads the languages and lazy routes that are needed to know which route a URL is. The
 * serializer cannot do it because the router needs its answer synchronously.
 */
@Injectable()
export class NgxTranslateRoutesUrlLoaderService {
  private readonly injector = inject(EnvironmentInjector)
  private readonly translate = inject(TranslateService)
  private readonly config = inject(NGX_TRANSLATE_ROUTES_CONFIG)
  private readonly serializer = inject(NgxTranslateRoutesUrlSerializer)

  /** Resolves a URL once everything it needs is loaded. */
  async resolve(url: string): Promise<ResolvedUrl> {
    await this.load(this.missingLanguages(url))

    const tried = new Set<Route>()
    let resolved = this.serializer.resolve(url)
    while (resolved.lazyRoute && !tried.has(resolved.lazyRoute)) {
      tried.add(resolved.lazyRoute)
      const children = await this.loadChildren(resolved.lazyRoute)
      if (children) {
        this.serializer.setLazyChildren(resolved.lazyRoute, children)
        resolved = this.serializer.resolve(url)
      }
    }
    return resolved
  }

  /** The URL the router would write for a route of the app in another language. */
  async translateUrl(url: string, lang: string): Promise<string> {
    const languages = [
      ...this.translate.getLangs(),
      ...this.config.availableLanguages,
    ]
    if (!languages.includes(lang)) {
      throw new Error(
        `ngx-translate-routes: "${lang}" is not one of the available languages.`,
      )
    }
    await this.load([lang])
    const { tree } = await this.resolve(url)
    return this.serializer.serializeFor(tree, lang)
  }

  missingLanguages(url: string): string[] {
    const { hasPrefix, isKnown, language } = this.serializer.resolve(url)
    const needed = [
      this.translate.getCurrentLang(),
      ...this.translate.getFallbackLangs(),
      hasPrefix ? language : null,
      // Without a prefix any language can be the one of the URL.
      ...(hasPrefix || isKnown ? [] : this.config.availableLanguages),
    ]
    return needed.filter(
      (lang): lang is string => !!lang && !this.translate.getTranslations(lang),
    )
  }

  private async load(languages: string[]): Promise<void> {
    await Promise.all(
      [...new Set(languages)]
        .filter((lang) => !this.translate.getTranslations(lang))
        .map((lang) => firstValueFrom(this.translate.reloadLang(lang))),
    )
  }

  /** `null` for a lazy NgModule, its routes are known once the router has loaded it. */
  private async loadChildren({ loadChildren }: Route): Promise<Route[] | null> {
    if (!loadChildren) return null
    const result = runInInjectionContext(this.injector, () => loadChildren())
    const loaded: unknown = await (isObservable(result)
      ? firstValueFrom(result)
      : result)
    const routes = (loaded as { default?: unknown } | null)?.default ?? loaded
    return Array.isArray(routes) ? (routes as Route[]) : null
  }
}
