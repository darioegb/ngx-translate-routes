import { Component, inject } from '@angular/core'
import { Router, RouterLink, RouterOutlet } from '@angular/router'
import { TranslateService } from '@ngx-translate/core'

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
    </nav>
    <router-outlet />
    <div style="height: 3000px"></div>
  `,
})
export class AppComponent {
  private readonly translate = inject(TranslateService)
  private readonly router = inject(Router)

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
