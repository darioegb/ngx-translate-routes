import { AsyncPipe } from '@angular/common'
import { Component, inject } from '@angular/core'
import { ActivatedRoute, Router } from '@angular/router'

@Component({
  selector: 'app-home',
  template: `<h1 data-testid="page">home</h1>`,
})
export class HomeComponent {}

@Component({
  selector: 'app-plain',
  template: `<h1 data-testid="page">plain</h1>`,
})
export class PlainComponent {}

@Component({
  selector: 'app-not-found',
  template: `<h1 data-testid="page">not found</h1>`,
})
export class NotFoundComponent {}

@Component({
  selector: 'app-member',
  imports: [AsyncPipe],
  template: `<h1 data-testid="page">
    member {{ (params | async)?.get('id') }}
  </h1>`,
})
export class MemberComponent {
  protected readonly params = inject(ActivatedRoute).paramMap
}

@Component({
  selector: 'app-team',
  imports: [AsyncPipe],
  template: `
    <h1 data-testid="page">team {{ (params | async)?.get('id') }}</h1>
    <p data-testid="state">{{ state }}</p>
  `,
})
export class TeamComponent {
  protected readonly params = inject(ActivatedRoute).paramMap
  /** The `state` this navigation carried, the way an app reads it. */
  protected readonly state = JSON.stringify(
    inject(Router).currentNavigation()?.extras.state ?? null,
  )
}
