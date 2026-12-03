import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { SearchResultsComponent } from './search-results.component';

describe('SearchResultsComponent', () => {
  let component: SearchResultsComponent;
  let fixture: ComponentFixture<SearchResultsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchResultsComponent],
      providers: [provideNoopAnimations(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchResultsComponent);
    component = fixture.componentInstance;
  });

  it('should render open space remaining seats card and room cards with equipments', () => {
    component.hasSearched = true;
    component.isLoading = false;
    component.slot = {
      date: '2030-05-15',
      start: '10:00',
      end: '12:00',
      duration: 2,
      start_time: '2030-05-15T10:00:00.000Z',
      end_time: '2030-05-15T12:00:00.000Z',
    };
    component.openSpace = {
      _id: 'os-1',
      space_type: 'open_space',
      name: 'Main Open Space',
      description: 'Shared area',
      is_active: true,
      total_seats: 30,
      price_per_hour_per_seat: 5,
      remaining_seats: 22,
    };
    component.rooms = [
      {
        _id: 'room-1',
        space_type: 'room',
        name: 'Salle Toubkal',
        description: 'Executive suite',
        is_active: true,
        capacity: 10,
        price_per_hour: 20,
        photos: [],
        equipments: [
          { _id: 'eq-1', name: 'Projector', icon: 'bi-projector', is_active: true },
        ],
      },
    ];

    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Main Open Space');
    expect(text).toContain('22 / 30 remaining seats');
    expect(text).toContain('Salle Toubkal');
    expect(text).toContain('Projector');
  });

  it('should render empty-state message when no spaces are available', () => {
    component.hasSearched = true;
    component.isLoading = false;
    component.rooms = [];
    component.openSpace = null;

    fixture.detectChanges();
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('No spaces available for this time slot');
  });
});
