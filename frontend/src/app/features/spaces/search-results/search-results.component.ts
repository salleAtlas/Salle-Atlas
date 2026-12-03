import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Room } from '../../../core/models/room.model';
import { OpenSpace } from '../../../core/models/open-space.model';
import { Equipment } from '../../../core/models/equipment.model';
import { SearchSlot, resolvePhotoUrl } from '../../../core/services/space.service';

@Component({
  selector: 'app-search-results',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './search-results.component.html',
  styleUrl: './search-results.component.scss',
})
export class SearchResultsComponent {
  @Input() rooms: Room[] = [];
  @Input() openSpace: OpenSpace | null = null;
  @Input() slot: SearchSlot | null = null;
  @Input() isLoading = false;
  @Input() hasSearched = false;

  get slotQueryParams(): Record<string, string | number> {
    if (!this.slot) {
      return {};
    }
    return {
      date: this.slot.date,
      start: this.slot.start,
      duration: this.slot.duration,
    };
  }

  getRoomCoverUrl(room: Room): string {
    return room.photos?.length ? resolvePhotoUrl(room.photos[0]) : '';
  }

  getEquipmentName(eq: Equipment | string): string {
    return typeof eq === 'string' ? eq : eq.name;
  }

  getBookingQueryParams(spaceId: string, spaceType: 'room' | 'open_space'): Record<string, string | number> {
    return {
      spaceId,
      spaceType,
      ...(this.slot
        ? {
            date: this.slot.date,
            start: this.slot.start,
            duration: this.slot.duration,
          }
        : {}),
    };
  }
}
