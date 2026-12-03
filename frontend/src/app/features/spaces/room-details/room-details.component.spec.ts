import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { RoomDetailsComponent } from './room-details.component';
import { SpaceService } from '../../../core/services/space.service';

describe('RoomDetailsComponent', () => {
  let spaceServiceSpy: jasmine.SpyObj<SpaceService>;

  function setup(routeId: string, queryParams: Record<string, string> = {}) {
    return TestBed.configureTestingModule({
      imports: [RoomDetailsComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: SpaceService, useValue: spaceServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: routeId }),
              queryParams,
            },
          },
        },
      ],
    }).compileComponents();
  }

  beforeEach(() => {
    spaceServiceSpy = jasmine.createSpyObj('SpaceService', ['getRoomById']);
  });

  it('should load room by :id and render name, capacity, price, and equipments', async () => {
    spaceServiceSpy.getRoomById.and.returnValue(
      of({
        room: {
          _id: 'room-42',
          space_type: 'room',
          name: 'Salle Atlas',
          description: 'Quiet workspace',
          is_active: true,
          capacity: 8,
          price_per_hour: 15,
          photos: [],
          equipments: [
            {
              _id: 'eq-1',
              name: 'Ecran 4K',
              icon: 'bi-tv',
              description: 'HDMI & USB-C',
              is_active: true,
            },
          ],
        },
      })
    );

    await setup('room-42', { date: '2030-05-15', start: '10:00', duration: '2' });

    const fixture: ComponentFixture<RoomDetailsComponent> = TestBed.createComponent(
      RoomDetailsComponent
    );
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(spaceServiceSpy.getRoomById).toHaveBeenCalledWith('room-42');
    expect(text).toContain('Salle Atlas');
    expect(text).toContain('8 people');
    expect(text).toContain('15 DT/h');
    expect(text).toContain('Ecran 4K');
    expect(text).toContain('Estimated Total: 30 DT');
  });

  it('should display error message on 404', async () => {
    spaceServiceSpy.getRoomById.and.returnValue(
      throwError(() => ({ status: 404, error: { error: 'Room not found' } }))
    );

    await setup('missing-id');

    const fixture: ComponentFixture<RoomDetailsComponent> = TestBed.createComponent(
      RoomDetailsComponent
    );
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(fixture.componentInstance.errorMessage).toBe('Room not found');
    expect(text).toContain('Room not found');
  });
});
