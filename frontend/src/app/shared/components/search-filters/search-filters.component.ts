import { Component, DestroyRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged, map, startWith, switchMap } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Equipment } from '../../../core/models/equipment.model';

export interface SpaceFilters {
  minCapacity: number | null;
  maxPrice: number | null;
  equipments: string[];
}

@Component({
  selector: 'app-search-filters',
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
  ],
  templateUrl: './search-filters.component.html',
  styleUrl: './search-filters.component.scss',
})
export class SearchFiltersComponent implements OnInit {
  private fb = inject(FormBuilder);
  private destroyRef = inject(DestroyRef);
  private resetTrigger$ = new Subject<void>();

  @Input() equipments: Equipment[] = [];
  @Input() initialFilters: SpaceFilters | null = null;
  @Output() filtersChange = new EventEmitter<SpaceFilters>();

  filterForm: FormGroup = this.fb.group({
    minCapacity: [null as number | null],
    maxPrice: [null as number | null],
    equipments: [[] as string[]],
  });

  ngOnInit(): void {
    if (this.initialFilters) {
      this.filterForm.patchValue(
        {
          minCapacity: this.initialFilters.minCapacity ?? null,
          maxPrice: this.initialFilters.maxPrice ?? null,
          equipments: Array.isArray(this.initialFilters.equipments)
            ? [...this.initialFilters.equipments]
            : [],
        },
        { emitEvent: false }
      );
    }

    this.resetTrigger$
      .pipe(
        startWith(undefined),
        switchMap(() =>
          this.filterForm.valueChanges.pipe(
            debounceTime(300),
            map((val) => this.normalizeFilters(val)),
            distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b))
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((normalized) => {
        this.filtersChange.emit(normalized);
      });
  }

  get hasActiveFilters(): boolean {
    const normalized = this.normalizeFilters(this.filterForm.getRawValue());
    return (
      normalized.minCapacity !== null ||
      normalized.maxPrice !== null ||
      normalized.equipments.length > 0
    );
  }

  resetFilters(): void {
    const empty: SpaceFilters = { minCapacity: null, maxPrice: null, equipments: [] };
    this.filterForm.reset(empty, { emitEvent: false });
    this.resetTrigger$.next();
    this.filtersChange.emit(empty);
  }

  private normalizeFilters(raw: {
    minCapacity?: number | string | null;
    maxPrice?: number | string | null;
    equipments?: string[] | null;
  }): SpaceFilters {
    const parsedCap = Number(raw?.minCapacity);
    const minCapacity =
      raw?.minCapacity !== null &&
      raw?.minCapacity !== undefined &&
      raw?.minCapacity !== '' &&
      Number.isFinite(parsedCap) &&
      parsedCap >= 1
        ? Math.floor(parsedCap)
        : null;

    const parsedPrice = Number(raw?.maxPrice);
    const maxPrice =
      raw?.maxPrice !== null &&
      raw?.maxPrice !== undefined &&
      raw?.maxPrice !== '' &&
      Number.isFinite(parsedPrice) &&
      parsedPrice > 0
        ? parsedPrice
        : null;

    const equipments = Array.isArray(raw?.equipments)
      ? [...raw.equipments].filter((id) => Boolean(id)).sort()
      : [];

    return { minCapacity, maxPrice, equipments };
  }
}
