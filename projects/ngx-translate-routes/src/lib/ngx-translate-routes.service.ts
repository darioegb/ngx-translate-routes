import { Location } from '@angular/common'
import {
  DestroyRef,
  Injectable,
  PendingTasks,
  Signal,
  computed,
  inject,
} from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { NavigationEnd, NavigationStart, Router } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { Observable, Subject, firstValueFrom } from 'rxjs'
import { NgxTranslateRoutesTitleStrategy } from './ngx-translate-routes-title.strategy'
import { NgxTranslateRoutesUrlLoaderService } from './ngx-translate-routes-url-loader.service'
import { NgxTranslateRoutesUrlSerializer } from './ngx-translate-routes-url-serializer'
import {
  NGX_TRANSLATE_ROUTES_CONFIG,
  NGX_TRANSLATE_ROUTES_SEO_LINKS,
} from './ngx-translate-routes.token'

/** Keeps the language, the URL and the title in step. The URLs are translated by the serializer. */
@Injectable({ providedIn: 'root' })
export class NgxTranslateRoutesService {
  private readonly destroyRef = inject(DestroyRef)
  private readonly location = inject(Location)
  private readonly pendingTasks = inject(PendingTasks)
  private readonly router = inject(Router)
  private readonly translate = inject(TranslateService)
  private readonly config = inject(NGX_TRANSLATE_ROUTES_CONFIG)
  private readonly serializer = inject(NgxTranslateRoutesUrlSerializer)
  private readonly loader = inject(NgxTranslateRoutesUrlLoaderService)
  private readonly seoLinks = inject(NGX_TRANSLATE_ROUTES_SEO_LINKS, {
    optional: true,
  })
  private readonly titleStrategy = inject(NgxTranslateRoutesTitleStrategy, {
    optional: true,
  })

  private readonly _languageChange = new Subject<void>()
  /** Emits once route translations for the new language have been applied. */
  readonly languageChange$: Observable<void> =
    this._languageChange.asObservable()

  /**
   * The current URL as the route config writes it, the same in every language: `/about` while
   * `router.url` is `/es/sobreNosotros`. It is `/` until the first navigation ends.
   */
  readonly originalUrl: Signal<string> = computed(
    () => this.router.lastSuccessfulNavigation()?.finalUrl?.toString() ?? '/',
  )

  /** The language of the URL the app was opened on, it wins over the one the app starts with. */
  private urlLanguage: string | null = null
  /**
   * Set by the first navigation. A language change before it belongs to the bootstrap of the
   * app (`translate.use(savedLang)`), and the navigation applies it.
   */
  private isStarted = false
  /** The language and the URL the browser was last left with. */
  private appliedLang: string | null = null
  private writtenUrl: string | null = null

  /**
   * The URL of a route in another language, without changing the current one, e.g. for the
   * links of a language selector: `translateUrl(router.url, 'es')` gives `/es/sobreNosotros`.
   * Query params and fragment are kept. Rejects for a language that is not available.
   */
  translateUrl(url: string, lang: string): Promise<string> {
    return this.loader.translateUrl(url, lang)
  }

  /**
   * The opposite of `translateUrl()`: `/es/sobreNosotros` gives `/about`. For the URLs that the
   * router hands to a guard or an event. It only knows the languages loaded so far.
   */
  getOriginalUrl(url: string): string {
    return this.serializer.parse(url).toString()
  }

  /** @internal Runs before the initial navigation. */
  async init(): Promise<void> {
    try {
      const { language } = await this.loader.resolve(this.location.path(true))
      this.urlLanguage = language
      await this.useLanguage(language)
    } catch (error) {
      // A failing translation loader must not stop the app from booting.
      this.handleError(error)
    }

    this.router.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (
          event instanceof NavigationStart &&
          event.navigationTrigger !== 'imperative'
        ) {
          this.run(() => this.followHistory())
        } else if (event instanceof NavigationEnd) {
          this.run(() => this.afterNavigation())
        }
      })
    this.translate.onLangChange
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ lang }) => {
        if (this.isStarted && lang !== this.appliedLang) {
          this.run(() => this.applyLanguage(lang))
        }
      })
  }

  private async useLanguage(lang: string | null): Promise<void> {
    if (lang && lang !== this.translate.getCurrentLang()) {
      await firstValueFrom(this.translate.use(lang))
    }
  }

  /** Back and forward: the entry can be in another language, even one not loaded since a reload. */
  private async followHistory(): Promise<void> {
    const url = this.location.path(true)
    const { hasPrefix, language } = this.serializer.resolve(url)
    const urlLanguage = hasPrefix ? language : null

    if (!this.loader.missingLanguages(url).length) {
      return this.useLanguage(urlLanguage)
    }
    // The router read this URL without knowing its translation, it has to read it again.
    const navigation = this.router.currentNavigation()
    const state = navigation?.extras.state
    navigation?.abort()
    try {
      await this.loader.resolve(url)
      await this.useLanguage(urlLanguage)
    } finally {
      await this.router.navigateByUrl(url, { replaceUrl: true, state })
    }
  }

  private async afterNavigation(): Promise<void> {
    // The language can have changed since the router wrote the URL.
    const { extras } = this.router.lastSuccessfulNavigation() ?? {}
    if (extras?.skipLocationChange || extras?.browserUrl) {
      this.writtenUrl = null
    } else {
      this.writeUrl()
    }

    if (!this.isStarted) {
      this.isStarted = true
      // The first `use()` sets the language before its translations are there.
      const lang = this.translate.getCurrentLang()
      this.appliedLang = lang && this.translate.getTranslations(lang) && lang
      await this.useLanguage(this.urlLanguage)
    }
    void this.seoLinks?.update()
  }

  private async applyLanguage(lang: string): Promise<void> {
    this.appliedLang = lang
    // It shows something else during a navigation, or when the app wrote its own URL.
    if (this.location.path(true) === this.writtenUrl) this.writeUrl()

    await this.titleStrategy?.refresh()
    this._languageChange.next()
    void this.seoLinks?.update()
  }

  private writeUrl(): void {
    const url = this.location.normalize(this.router.url)
    if (this.location.path(true) !== url) {
      // Without the state, the router loses `navigationId` and the app its own `state`.
      this.location.replaceState(url, '', this.location.getState())
    }
    this.writtenUrl = url
  }

  /** The server waits for it before it sends the page. */
  private run(task: () => Promise<void>): void {
    const done = this.pendingTasks.add()
    task()
      .catch((error: unknown) => this.handleError(error))
      .finally(done)
  }

  private handleError(error: unknown): void {
    if (this.config.onError) {
      this.config.onError(error)
    } else {
      console.error('Error translating the URL:', error)
    }
  }
}
