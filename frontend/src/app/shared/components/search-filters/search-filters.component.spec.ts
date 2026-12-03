import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { SearchFiltersComponent, SpaceFilters } from './search-filters.component';
import { Equipment } from '../../../core/models/equipment.model';

describe('SearchFiltersComponent', () => {
  let component: SearchFiltersComponent;
  let fixture: ComponentFixture<SearchFiltersComponent>;

  const mockEquipments: Equipment[] = [
    { _id: 'eq1', name: 'Ecran 4K', icon: 'bi-tv', is_active: true },
    { _id: 'eq2', name: 'Tableau Blanc', icon: 'bi-easel', is_active: true },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchFiltersComponent],
      providers: [provideNoopAnimations()],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchFiltersComponent);
    component = fixture.componentInstance;
    component.equipments = mockEquipments;
    fixture.detectChanges();
  });

  it('should create and render equipment options', () => {
    expect(component).toBeTruthy();
    expect(component.equipments.length).toBe(2);
    expect(component.hasActiveFilters).toBeFalse();
  });

  it('should debounce filter changes by 300ms and emit normalized SpaceFilters', fakeAsync(() => {
    const emitted: SpaceFilters[] = [];
    component.filtersChange.subscribe((val) => emitted.push(val));

    component.filterForm.patchValue({
      minCapacity: 4,
      maxPrice: 25,
      equipments: ['eq2', 'eq1'],
    });

    tick(200);
    expect(emitted.length).toBe(0);

    tick(100);
    expect(emitted).toEqual([
      {
        minCapacity: 4,
        maxPrice: 25,
        equipments: ['eq1', 'eq2'],
      },
    ]);
  }));

  it('should clear all controls and emit empty filters immediately on resetFilters()', fakeAsync(() => {
    const emitted: SpaceFilters[] = [];
    component.filtersChange.subscribe((val) => emitted.push(val));

    component.filterForm.patchValue({
      minCapacity: 6,
      maxPrice: 30,
      equipments: ['eq1'],
    });
    tick(300);
    expect(emitted.length).toBe(1);
    expect(component.hasActiveFilters).toBeTrue();

    component.resetFilters();

    expect(component.filterForm.value).toEqual({
      minCapacity: null,
      maxPrice: null,
      equipments: [],
    });
    expect(component.hasActiveFilters).toBeFalse();
    expect(emitted[emitted.length - 1]).toEqual({
      minCapacity: null,
      maxPrice: null,
      equipments: [],
    });
  }));
});
