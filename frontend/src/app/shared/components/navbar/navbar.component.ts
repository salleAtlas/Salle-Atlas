import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink],
  template: `
    <header class="navbar">
      <div class="navbar-inner">
        <a routerLink="/" class="brand">Salle Atlas</a>

        <nav class="nav-links">
          <a routerLink="/search" class="nav-pill">Accueil</a>

          @if (authService.isAuthenticated()) {
            <a routerLink="/my-reservations" class="nav-pill">Mes réservations</a>
            <span class="nav-user">
              Bonjour, {{ authService.currentUser()?.first_name || 'Client' }}
            </span>
            <button type="button" class="nav-pill" (click)="logout()">Déconnexion</button>
          } @else {
            <a routerLink="/login" class="nav-pill">Connexion</a>
            <a routerLink="/register" class="nav-pill nav-pill-accent">Inscription</a>
          }
        </nav>
      </div>
    </header>
  `,
  styles: [
    `
      .navbar {
        background: var(--bg-card);
        border-bottom: 1px solid var(--border-soft);
      }
      .navbar-inner {
        max-width: 1200px;
        margin: 0 auto;
        padding: 0.85rem 1.5rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
      }
      .brand {
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--text-main);
        text-decoration: none;
      }
      .nav-links {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        flex-wrap: wrap;
      }
      .nav-pill {
        padding: 0.45rem 0.9rem;
        border: 1px solid var(--border-input);
        border-radius: 8px;
        background: #ffffff;
        color: var(--text-main);
        font-size: 0.875rem;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
      }
      .nav-pill:hover {
        border-color: var(--accent);
      }
      .nav-pill-accent {
        background: var(--accent);
        border-color: var(--accent);
        color: #ffffff;
      }
      .nav-pill-accent:hover {
        background: var(--accent-hover);
      }
      .nav-user {
        font-size: 0.875rem;
        color: var(--text-muted);
        margin: 0 0.25rem;
      }
    `,
  ],
})
export class NavbarComponent {
  readonly authService = inject(AuthService);

  logout(): void {
    this.authService.logout();
  }
}
