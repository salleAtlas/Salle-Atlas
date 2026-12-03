import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  ReservationService,
  ReservationTab,
  ClientReservationItem,
} from '../../../core/services/reservation.service';
import { QrStatus } from '../../../core/models/reservation.model';

@Component({
  selector: 'app-my-reservations',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatTabsModule,
    MatCardModule,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './my-reservations.component.html',
  styleUrl: './my-reservations.component.scss',
})
export class MyReservationsComponent implements OnInit {
  private reservationService = inject(ReservationService);

  selectedTabIndex = 0;
  activeTab: ReservationTab = 'upcoming';
  reservations: ClientReservationItem[] = [];
  isLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadReservations('upcoming');
  }

  onTabChange(index: number): void {
    this.selectedTabIndex = index;
    const tab: ReservationTab = index === 1 ? 'past' : 'upcoming';
    this.activeTab = tab;
    this.loadReservations(tab);
  }

  loadReservations(tab: ReservationTab): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.reservationService.getMyReservations(tab).subscribe({
      next: (res) => {
        this.reservations = res.reservations || [];
        this.isLoading = false;
      },
      error: (err) => {
        this.reservations = [];
        this.isLoading = false;
        this.errorMessage = err.error?.error || 'Unable to load reservations. Please try again.';
      },
    });
  }

  getSpaceName(item: ClientReservationItem): string {
    if (item.space_id && typeof item.space_id === 'object' && item.space_id.name) {
      return item.space_id.name;
    }
    return item.space_type === 'room' ? 'Private Room' : 'Open Space';
  }

  getSpaceTypeLabel(spaceType: 'room' | 'open_space'): string {
    return spaceType === 'room' ? 'Room' : 'Open Space';
  }

  getQrStatusLabel(status?: QrStatus): string {
    switch (status) {
      case 'USED':
        return 'Used';
      case 'EXPIRED':
        return 'Expired';
      case 'VALID':
      default:
        return 'Valid QR';
    }
  }
}
