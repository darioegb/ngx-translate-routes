import { Location, PlatformLocation } from '@angular/common'
import { DOCUMENT, Injectable, PendingTasks, inject } from '@angular/core'
import { Router } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { NGX_TRANSLATE_ROUTES_CONFIG } from './ngx-translate-routes.token'
import { NgxTranslateRoutesUrlLoaderService } from './ngx-translate-routes-url-loader.service'
import { NgxTranslateRoutesUrlSerializer } from './ngx-translate-routes-url-serializer'

interface SeoLink {
  rel: 'canonical' | 'alternate'
  href: string
  hreflang?: string
}

const SEO_LINKS_SELECTOR =
  'link[rel="canonical"], link[rel="alternate"][hreflang]'

/**
 * Keeps the `canonical` and `hreflang` links of the page in the `<head>`. Provided by
 * `withSeoLinks()`, the library calls `update()` once the URL has been translated.
 */
@Injectable()
export class NgxTranslateRoutesSeoLinksService {
  private readonly document = inject(DOCUMENT)
  private readonly location = inject(Location)
  private readonly platformLocation = inject(PlatformLocation)
  private readonly pendingTasks = inject(PendingTasks)
  private readonly router = inject(Router)
  private readonly translate = inject(TranslateService)
  private readonly config = inject(NGX_TRANSLATE_ROUTES_CONFIG)
  private readonly serializer = inject(NgxTranslateRoutesUrlSerializer)
  private readonly loader = inject(NgxTranslateRoutesUrlLoaderService)

  /** Only the latest request may write, a slow language must not bring back an older page. */
  private _request = 0

  async update(): Promise<void> {
    const request = ++this._request
    // The server has to wait for the links before it sends the page.
    const done = this.pendingTasks.add()
    let links: SeoLink[] = []

    try {
      links = await this.buildLinks()
    } catch (error) {
      if (this.config.onError) {
        this.config.onError(error)
      } else {
        console.error('Error creating the SEO links:', error)
      }
    }

    // After a failure there are no links, those of the previous page would be wrong here.
    if (request === this._request) this.render(links)
    done()
  }

  private async buildLinks(): Promise<SeoLink[]> {
    const current = this.serializer.currentLang
    if (!current || this.isUnknownPage()) return []

    const url = this.pageUrl()
    const languages = [...new Set([current, ...this.config.availableLanguages])]
    const hrefs = new Map(
      await Promise.all(
        languages.map(
          async (lang) =>
            [
              lang,
              this.absoluteUrl(await this.loader.translateUrl(url, lang)),
            ] as const,
        ),
      ),
    )

    const canonical: SeoLink = { rel: 'canonical', href: hrefs.get(current)! }
    // One URL for every language, such as a route that is not translated, has no alternates.
    if (new Set(hrefs.values()).size < 2) return [canonical]

    const alternates = [...hrefs].map(([lang, href]): SeoLink => ({
      rel: 'alternate',
      hreflang: lang.replaceAll('_', '-'),
      href,
    }))
    const fallback = hrefs.get(this.translate.getFallbackLang() ?? '')
    if (fallback) {
      alternates.push({
        rel: 'alternate',
        hreflang: 'x-default',
        href: fallback,
      })
    }
    return [canonical, ...alternates]
  }

  /** A page that does not exist, shown by the `**` route. */
  private isUnknownPage(): boolean {
    let route = this.router.routerState.snapshot.root
    while (route.firstChild) route = route.firstChild
    return route.routeConfig?.path === '**'
  }

  /** The current URL with no fragment, and only the query params that make it another page. */
  private pageUrl(): string {
    const tree = this.router.parseUrl(this.router.url)
    const kept = this.config.seoLinks?.queryParams ?? []
    tree.fragment = null
    tree.queryParams = Object.fromEntries(
      Object.entries(tree.queryParams).filter(([name]) => kept.includes(name)),
    )
    return this.router.serializeUrl(tree)
  }

  private absoluteUrl(url: string): string {
    const { protocol, hostname, port } = this.platformLocation
    const host = port ? `${hostname}:${port}` : hostname
    const origin =
      this.config.seoLinks?.origin?.replace(/\/$/, '') ?? `${protocol}//${host}`
    return origin + this.location.prepareExternalUrl(url)
  }

  private render(links: SeoLink[]): void {
    const { head } = this.document
    head.querySelectorAll(SEO_LINKS_SELECTOR).forEach((link) => link.remove())

    for (const { rel, href, hreflang } of links) {
      const link = this.document.createElement('link')
      link.setAttribute('rel', rel)
      if (hreflang) link.setAttribute('hreflang', hreflang)
      link.setAttribute('href', href)
      head.appendChild(link)
    }
  }
}
