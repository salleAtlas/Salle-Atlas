import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SearchComponent } from './search.component';
import { SpaceService, AvailableSpacesResponse } from '../../../core/services/space.service';

describe('SearchComponent', () => {
  let component: SearchComponent;
  let fixture: ComponentFixture<SearchComponent>;
  let spaceServiceSpy: jasmine.SpyObj<SpaceService>;
  let router: Router;

  beforeEach(async () => {
    spaceServiceSpy = jasmine.createSpyObj('SpaceService', [
      'getPublicSettings',
      'getAvailableSpaces',
    ]);
    spaceServiceSpy.getPublicSettings.and.returnValue(
      of({
        settings: {
          min_duration_hours: 1,
          max_duration_hours: 8,
          opening_time: '08:00',
          closing_time: '20:00',
          closed_days_of_week: [0],
          specific_closed_dates: [],
        },
      })
    );

    await TestBed.configureTestingModule({
      imports: [SearchComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: SpaceService, useValue: spaceServiceSpy },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(SearchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and compute live end time (09:00 + 2h -> 11:00)', () => {
    expect(component).toBeTruthy();
    component.searchForm.patchValue({ start: '09:00', duration: 2 });
    expect(component.computedEndTime).toBe('11:00');
  });

  it('should call SpaceService.getAvailableSpaces on valid submit and render results', () => {
    const mockResponse: AvailableSpacesResponse = {
      slot: {
        date: '2030-05-15',
        start: '10:00',
        end: '12:00',
        duration: 2,
        start_time: '2030-05-15T10:00:00.000Z',
        end_time: '2030-05-15T12:00:00.000Z',
      },
      rooms: [
        {
          _id: 'r1',
          space_type: 'room',
          name: 'Salle Atlas',
          description: 'Bright meeting room',
          is_active: true,
          capacity: 8,
          price_per_hour: 15,
          photos: [],
          equipments: [],
        },
      ],
      open_space: null,
    };

    spaceServiceSpy.getAvailableSpaces.and.returnValue(of(mockResponse));
    component.searchForm.setValue({
      date: '2030-05-15',
      start: '10:00',
      duration: 2,
    });

    component.onSearch();
    fixture.detectChanges();

    expect(spaceServiceSpy.getAvailableSpaces).toHaveBeenCalledWith({
      date: '2030-05-15',
      start: '10:00',
      duration: 2,
    });
    expect(component.rooms.length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Salle Atlas');
  });

  it('should display errorMessage on backend 400 error', () => {
    spaceServiceSpy.getAvailableSpaces.and.returnValue(
      throwError(() => ({
        status: 400,
        error: { error: 'Requested slot is outside operating hours' },
      }))
    );

    component.searchForm.setValue({
      date: '2030-05-15',
      start: '06:00',
      duration: 2,
    });

    component.onSearch();
    fixture.detectChanges();

    expect(component.isLoading).toBeFalse();
    expect(component.errorMessage).toBe('Requested slot is outside operating hours');
    expect(fixture.nativeElement.textContent).toContain('Requested slot is outside operating hours');
  });
});
