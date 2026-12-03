import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  ReservationService,
  ClientReservationItem,
} from '../../../core/services/reservation.service';
import { QrStatus } from '../../../core/models/reservation.model';

export type CalendarViewMode = 'month' | 'week';

export interface CalendarDayCell {
  dateStr: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  reservations: ClientReservationItem[];
}

const MONTH_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const SHORT_MONTH_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  timeZone: 'UTC',
});

@Component({
  selector: 'app-my-calendar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './my-calendar.component.html',
  styleUrl: './my-calendar.component.scss',
})
export class MyCalendarComponent implements OnInit {
  private reservationService = inject(ReservationService);

  viewMode: CalendarViewMode = 'month';
  anchorDate: Date = this.normalizeUtcDate(new Date());
  days: CalendarDayCell[] = [];
  reservations: ClientReservationItem[] = [];
  isLoading = false;
  errorMessage = '';
  readonly weekDayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  ngOnInit(): void {
    this.buildAndLoad();
  }

  onViewModeChange(mode: CalendarViewMode): void {
    if (!mode || this.viewMode === mode) return;
    this.viewMode = mode;
    this.buildAndLoad();
  }

  previousPeriod(): void {
    if (this.viewMode === 'month') {
      this.anchorDate = new Date(
        Date.UTC(this.anchorDate.getUTCFullYear(), this.anchorDate.getUTCMonth() - 1, 1)
      );
    } else {
      this.anchorDate = this.addUtcDays(this.anchorDate, -7);
    }
    this.buildAndLoad();
  }

  nextPeriod(): void {
    if (this.viewMode === 'month') {
      this.anchorDate = new Date(
        Date.UTC(this.anchorDate.getUTCFullYear(), this.anchorDate.getUTCMonth() + 1, 1)
      );
    } else {
      this.anchorDate = this.addUtcDays(this.anchorDate, 7);
    }
    this.buildAndLoad();
  }

  goToToday(): void {
    this.anchorDate = this.normalizeUtcDate(new Date());
    this.buildAndLoad();
  }

  get periodLabel(): string {
    if (this.viewMode === 'month') {
      return MONTH_FORMAT.format(this.anchorDate);
    }
    if (this.days.length === 0) {
      return MONTH_FORMAT.format(this.anchorDate);
    }
    const first = new Date(`${this.days[0].dateStr}T00:00:00.000Z`);
    const last = new Date(`${this.days[this.days.length - 1].dateStr}T00:00:00.000Z`);
    const startPart = `${first.getUTCDate()} ${SHORT_MONTH_FORMAT.format(first)}`;
    const endPart = `${last.getUTCDate()} ${SHORT_MONTH_FORMAT.format(last)} ${last.getUTCFullYear()}`;
    if (first.getUTCFullYear() !== last.getUTCFullYear()) {
      return `${startPart} ${first.getUTCFullYear()} – ${endPart}`;
    }
    return `${startPart} – ${endPart}`;
  }

  getSpaceName(item: ClientReservationItem): string {
    if (item.space_id && typeof item.space_id === 'object' && item.space_id.name) {
      return item.space_id.name;
    }
    return item.space_type === 'room' ? 'Private Room' : 'Open Space';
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

  private buildAndLoad(): void {
    this.days = this.buildGridDays();
    if (this.days.length === 0) return;

    const from = `${this.days[0].dateStr}T00:00:00.000Z`;
    const to = `${this.days[this.days.length - 1].dateStr}T23:59:59.999Z`;

    this.isLoading = true;
    this.errorMessage = '';

    this.reservationService.getMyReservationsByRange(from, to).subscribe({
      next: (res) => {
        this.reservations = res.reservations || [];
        this.assignReservationsToDays(this.reservations);
        this.isLoading = false;
      },
      error: (err) => {
        this.reservations = [];
        this.assignReservationsToDays([]);
        this.isLoading = false;
        this.errorMessage = err.error?.error || 'Unable to load calendar reservations.';
      },
    });
  }

  private buildGridDays(): CalendarDayCell[] {
    const todayStr = this.toUtcDateStr(new Date());
    const year = this.anchorDate.getUTCFullYear();
    const month = this.anchorDate.getUTCMonth();

    let gridStart: Date;
    let totalCells: number;

    if (this.viewMode === 'week') {
      const mondayOffset = (this.anchorDate.getUTCDay() + 6) % 7;
      gridStart = this.addUtcDays(this.anchorDate, -mondayOffset);
      totalCells = 7;
    } else {
      const monthStart = new Date(Date.UTC(year, month, 1));
      const monthEnd = new Date(Date.UTC(year, month + 1, 0));
      const mondayOffset = (monthStart.getUTCDay() + 6) % 7;
      gridStart = this.addUtcDays(monthStart, -mondayOffset);
      const needed = mondayOffset + monthEnd.getUTCDate();
      totalCells = needed <= 35 ? 35 : 42;
    }

    const cells: CalendarDayCell[] = [];
    for (let i = 0; i < totalCells; i += 1) {
      const cellDate = this.addUtcDays(gridStart, i);
      const dateStr = this.toUtcDateStr(cellDate);
      cells.push({
        dateStr,
        dayNumber: cellDate.getUTCDate(),
        isCurrentMonth: cellDate.getUTCMonth() === month && cellDate.getUTCFullYear() === year,
        isToday: dateStr === todayStr,
        reservations: [],
      });
    }
    return cells;
  }

  private assignReservationsToDays(items: ClientReservationItem[]): void {
    const byDate = new Map<string, ClientReservationItem[]>();
    for (const item of items) {
      const key = item.date || item.start_time.slice(0, 10);
      const bucket = byDate.get(key) || [];
      bucket.push(item);
      byDate.set(key, bucket);
    }

    for (const day of this.days) {
      day.reservations = byDate.get(day.dateStr) || [];
    }
  }

  private normalizeUtcDate(date: Date): Date {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  }

  private addUtcDays(date: Date, offset: number): Date {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + offset));
  }

  private toUtcDateStr(date: Date): string {
    return date.toISOString().slice(0, 10);
  }
}
