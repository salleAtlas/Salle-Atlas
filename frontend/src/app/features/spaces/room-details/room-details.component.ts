import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { SpaceService, resolvePhotoUrl } from '../../../core/services/space.service';
import { Room } from '../../../core/models/room.model';
import { Equipment } from '../../../core/models/equipment.model';

@Component({
  selector: 'app-room-details',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDividerModule,
  ],
  templateUrl: './room-details.component.html',
  styleUrl: './room-details.component.scss',
})
export class RoomDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private spaceService = inject(SpaceService);

  room: Room | null = null;
  isLoading = true;
  errorMessage = '';

  slotDate = '';
  slotStart = '';
  slotDuration: number | null = null;

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParams;
    if (qp['date'] && qp['start'] && qp['duration']) {
      const parsedDuration = Number(qp['duration']);
      if (Number.isFinite(parsedDuration) && parsedDuration >= 1) {
        this.slotDate = String(qp['date']);
        this.slotStart = String(qp['start']);
        this.slotDuration = parsedDuration;
      }
    }

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.isLoading = false;
      this.errorMessage = 'Room not found';
      return;
    }

    this.spaceService.getRoomById(id).subscribe({
      next: ({ room }) => {
        this.room = room;
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error?.error || 'Room not found';
      },
    });
  }

  get hasSlotParams(): boolean {
    return Boolean(this.slotDate && this.slotStart && this.slotDuration);
  }

  get backQueryParams(): Record<string, string | number> {
    return this.hasSlotParams
      ? { date: this.slotDate, start: this.slotStart, duration: this.slotDuration! }
      : {};
  }

  get bookingQueryParams(): Record<string, string | number> {
    if (!this.room) {
      return {};
    }
    return {
      spaceId: this.room._id,
      spaceType: 'room',
      ...this.backQueryParams,
    };
  }

  get computedSlotEnd(): string {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(this.slotStart);
    if (!match || !this.slotDuration) {
      return '';
    }
    const totalMinutes =
      (Number(match[1]) * 60 + Number(match[2]) + this.slotDuration * 60) % (24 * 60);
    return `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(
      totalMinutes % 60
    ).padStart(2, '0')}`;
  }

  get estimatedTotal(): number {
    if (!this.room || !this.slotDuration) {
      return 0;
    }
    return this.room.price_per_hour * this.slotDuration;
  }

  getPhotoUrl(photo: string): string {
    return resolvePhotoUrl(photo);
  }

  isEquipmentObject(eq: Equipment | string): eq is Equipment {
    return typeof eq === 'object' && eq !== null && 'name' in eq;
  }
}
