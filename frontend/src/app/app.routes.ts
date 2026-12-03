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
    path: 'my-calendar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reservations/my-calendar/my-calendar.component').then(
        (m) => m.MyCalendarComponent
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
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      ),
  },
  {
    path: 'reset-password/:token',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent
      ),
  },
  {
    path: 'booking/confirm',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/booking/booking-confirm/booking-confirm.component').then(
        (m) => m.BookingConfirmComponent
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
