import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'search',
    pathMatch: 'full',
  },
  {
    path: 'search',
    loadComponent: () =>
      import('./features/spaces/search/search.component').then(
        (m) => m.SearchComponent
      ),
  },
  {
    path: 'rooms/:id',
    loadComponent: () =>
      import('./features/spaces/room-details/room-details.component').then(
        (m) => m.RoomDetailsComponent
      ),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then(
        (m) => m.RegisterComponent
      ),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(
        (m) => m.LoginComponent
      ),
  },
];
