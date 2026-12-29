import { Routes } from '@angular/router'
import {
  HomeComponent,
  NotFoundComponent,
  PlainComponent,
  TeamComponent,
} from './pages'

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent, title: 'home' },
  { path: 'search', component: HomeComponent, title: 'home' },
  { path: 'team/:id', component: TeamComponent, title: 'team' },
  {
    path: 'users',
    loadChildren: () => import('./users.routes').then((m) => m.usersRoutes),
  },
  {
    path: 'plain',
    component: PlainComponent,
    title: 'Plain',
    data: { skipTranslation: true },
  },
  {
    path: '**',
    component: NotFoundComponent,
    title: 'Not found',
    data: { skipTranslation: true },
  },
]
