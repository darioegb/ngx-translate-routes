import { Routes } from '@angular/router'
import { MemberComponent } from './pages'

export const usersRoutes: Routes = [
  { path: 'profile/:id', component: MemberComponent, title: 'member' },
]
