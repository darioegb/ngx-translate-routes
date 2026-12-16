import { Routes } from '@angular/router'
import { ListusersComponent } from '../listusers/listusers.component'
import { ProfileComponent } from '../profile/profile.component'

export const usersRoutes: Routes = [
  {
    path: '',
    title: 'users.root',
    children: [
      {
        path: 'profile/:userId',
        component: ProfileComponent,
        title: 'users.profile',
      },
      {
        path: 'myAccount',
        component: ListusersComponent,
        title: 'users.myAccount',
      },
    ],
  },
]
