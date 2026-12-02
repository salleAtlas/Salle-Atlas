import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
  SpaceService,
  SearchSlot,
  PublicOperatingSettings,
} from '../../../core/services/space.service';
import { Room } from '../../../core/models/room.model';
import { OpenSpace } from '../../../core/models/open-space.model';
import { SearchResultsComponent } from '../search-results/search-results.component';

function getTomorrowUtcDate(): string {
  return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    SearchResultsComponent,
  ],
  templateUrl: './search.component.html',
  styleUrl: './search.component.scss',
})
export class SearchComponent implements OnInit {
  private fb = inject(FormBuilder);
  private spaceService = inject(SpaceService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  settings: PublicOperatingSettings = {
    min_duration_hours: 1,
    max_duration_hours: 8,
    opening_time: '08:00',
    closing_time: '20:00',
    closed_days_of_week: [0],
    specific_closed_dates: [],
  };

  durationOptions: number[] = [1, 2, 3, 4, 5, 6, 7, 8];

  searchForm: FormGroup = this.fb.group({
    date: [getTomorrowUtcDate(), [Validators.required]],
    start: ['09:00', [Validators.required]],
    duration: [2, [Validators.required, Validators.min(1)]],
  });

  rooms: Room[] = [];
  openSpace: OpenSpace | null = null;
  slot: SearchSlot | null = null;
  isLoading = false;
  hasSearched = false;
  errorMessage = '';

  ngOnInit(): void {
    this.spaceService.getPublicSettings().subscribe({
      next: ({ settings }) => {
        if (settings) {
          this.settings = settings;
          this.durationOptions = this.buildDurationOptions(
            settings.min_duration_hours,
            settings.max_duration_hours
          );
        }
      },
      error: () => {
        // Keep default operating settings fallback when offline/unavailable
      },
    });

    const qp = this.route.snapshot.queryParams;
    if (qp['date'] && qp['start'] && qp['duration']) {
      const parsedDuration = Number(qp['duration']);
      this.searchForm.patchValue({
        date: qp['date'],
        start: qp['start'],
        duration: Number.isFinite(parsedDuration) && parsedDuration >= 1 ? parsedDuration : 2,
      });
      this.onSearch();
    }
  }

  get computedEndTime(): string {
    const endTotalMinutes = this.getEndTotalMinutes();
    if (endTotalMinutes === null) {
      return '';
    }
    const normalized = endTotalMinutes % (24 * 60);
    const endHour = Math.floor(normalized / 60);
    const endMinute = normalized % 60;
    return `${String(endHour).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`;
  }

  get crossesMidnight(): boolean {
    const endTotalMinutes = this.getEndTotalMinutes();
    return endTotalMinutes !== null && endTotalMinutes >= 24 * 60;
  }

  onSearch(): void {
    if (this.searchForm.invalid) {
      this.searchForm.markAllAsTouched();
      return;
    }

    const { date, start, duration } = this.searchForm.value;
    const params = {
      date: String(date).trim(),
      start: String(start).trim(),
      duration: Number(duration),
    };

    this.isLoading = true;
    this.errorMessage = '';

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      replaceUrl: true,
    });

    this.spaceService.getAvailableSpaces(params).subscribe({
      next: (res) => {
        this.rooms = res.rooms;
        this.openSpace = res.open_space;
        this.slot = res.slot;
        this.hasSearched = true;
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.hasSearched = false;
        this.rooms = [];
        this.openSpace = null;
        this.slot = null;
        this.errorMessage =
          err.error?.error || 'Unable to load available spaces. Please verify your time slot.';
      },
    });
  }

  private getEndTotalMinutes(): number | null {
    const start = String(this.searchForm.get('start')?.value || '').trim();
    const duration = Number(this.searchForm.get('duration')?.value);
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(start);
    if (!match || !Number.isFinite(duration) || duration < 1) {
      return null;
    }
    const startHours = Number(match[1]);
    const startMinutes = Number(match[2]);
    return startHours * 60 + startMinutes + duration * 60;
  }

  private buildDurationOptions(min: number, max: number): number[] {
    const options: number[] = [];
    for (let h = min; h <= max; h += 1) {
      options.push(h);
    }
    return options.length > 0 ? options : [1, 2, 3, 4, 5, 6, 7, 8];
  }
}
