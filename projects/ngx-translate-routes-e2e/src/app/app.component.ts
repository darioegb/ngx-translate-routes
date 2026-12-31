import { Component, inject } from '@angular/core'
import { toSignal } from '@angular/core/rxjs-interop'
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterOutlet,
} from '@angular/router'
import { TranslateService } from '@ngx-translate/core'
import { filter, switchMap } from 'rxjs'
import { NgxTranslateRoutesService } from 'projects/ngx-translate-routes/src/public-api'

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    <nav style="position: fixed; right: 0; top: 0">
      <a routerLink="/home">home</a>
      <a
        routerLink="/team/42"
        [queryParams]="{ tab: 1 }"
        fragment="top"
        [state]="{ from: 'list' }"
        >team 42</a
      >
      <a routerLink="/team/7">team 7</a>
      <a routerLink="/users/profile/1">member 1</a>
      <a routerLink="/plain">plain</a>
      <button (click)="use('en')">en</button>
      <button (click)="use('es')">es</button>
      <button (click)="visitMany()">visit many</button>
      <a data-testid="english" [href]="english()">in English</a>
      <output data-testid="original-url">{{ originalUrl() }}</output>
    </nav>
    <router-outlet />
    <div style="height: 3000px"></div>
  `,
})
export class AppComponent {
  private readonly translate = inject(TranslateService)
  private readonly router = inject(Router)
  private readonly translateRoutes = inject(NgxTranslateRoutesService)

  protected readonly originalUrl = this.translateRoutes.originalUrl

  /** A real link to the current page in English. */
  protected readonly english = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      switchMap(() => this.translateRoutes.translateUrl(this.router.url, 'en')),
    ),
  )

  protected use(lang: string): void {
    this.translate.use(lang)
  }

  /** More pages than the library remembers, each given time to have its URL translated. */
  protected async visitMany(): Promise<void> {
    for (let id = 1000; id < 1250; id++) {
      await this.router.navigateByUrl(`/team/${id}`)
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
  }
}
