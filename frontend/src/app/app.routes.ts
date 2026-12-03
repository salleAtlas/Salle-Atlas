import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'search',
    pathMatch: 'full',
  },
  {
    path: 'my-reservations',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reservations/my-reservations/my-reservations.component').then(
        (m) => m.MyReservationsComponent
      ),
  },
  {
    path: 'reservations/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reservations/reservation-details/reservation-details.component').then(
        (m) => m.ReservationDetailsComponent
      ),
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
  {
    path: 'payment-success',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/booking/payment-success/payment-success.component').then(
        (m) => m.PaymentSuccessComponent
      ),
  },
  {
    path: 'payment-failed',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/booking/payment-failed/payment-failed.component').then(
        (m) => m.PaymentFailedComponent
      ),
  },
];
