import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { SpaceService, AvailableSpacesResponse, PublicOperatingSettings } from './space.service';
import { environment } from '../../../environments/environment';
import { Room } from '../models/room.model';

describe('SpaceService', () => {
  let service: SpaceService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SpaceService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SpaceService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('getAvailableSpaces should send GET /api/spaces/available with query params', () => {
    const mockResponse: AvailableSpacesResponse = {
      slot: {
        date: '2030-05-15',
        start: '10:00',
        end: '12:00',
        duration: 2,
        start_time: '2030-05-15T10:00:00.000Z',
        end_time: '2030-05-15T12:00:00.000Z',
      },
      rooms: [],
      open_space: null,
    };

    service
      .getAvailableSpaces({ date: '2030-05-15', start: '10:00', duration: 2 })
      .subscribe((res) => {
        expect(res).toEqual(mockResponse);
      });

    const req = httpTesting.expectOne(
      (r) =>
        r.url === `${environment.apiUrl}/spaces/available` &&
        r.params.get('date') === '2030-05-15' &&
        r.params.get('start') === '10:00' &&
        r.params.get('duration') === '2'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);
  });

  it('getRoomById should send GET /api/rooms/:id', () => {
    const mockRoom: Room = {
      _id: 'room-1',
      space_type: 'room',
      name: 'Salle Atlas',
      description: 'Conference room',
      is_active: true,
      capacity: 8,
      price_per_hour: 15,
      photos: [],
      equipments: [],
    };

    service.getRoomById('room-1').subscribe((res) => {
      expect(res.room).toEqual(mockRoom);
    });

    const req = httpTesting.expectOne(`${environment.apiUrl}/rooms/room-1`);
    expect(req.request.method).toBe('GET');
    req.flush({ room: mockRoom });
  });

  it('getPublicSettings should send GET /api/spaces/settings', () => {
    const mockSettings: PublicOperatingSettings = {
      min_duration_hours: 1,
      max_duration_hours: 8,
      opening_time: '08:00',
      closing_time: '20:00',
      closed_days_of_week: [0],
      specific_closed_dates: [],
    };

    service.getPublicSettings().subscribe((res) => {
      expect(res.settings).toEqual(mockSettings);
    });

    const req = httpTesting.expectOne(`${environment.apiUrl}/spaces/settings`);
    expect(req.request.method).toBe('GET');
    req.flush({ settings: mockSettings });
  });
});
