import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import {
  ReservationService,
  MyReservationsResponse,
  MyReservationsRangeResponse,
  CreateReservationPayload,
  CreateReservationResponse,
} from './reservation.service';
import { environment } from '../../../environments/environment';

describe('ReservationService', () => {
  let service: ReservationService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ReservationService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReservationService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('getMyReservations("upcoming") should send GET /api/reservations/me?status=upcoming', () => {
    const mockResponse: MyReservationsResponse = {
      status: 'upcoming',
      reservations: [],
    };

    service.getMyReservations('upcoming').subscribe((res) => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpTesting.expectOne(
      (r) => r.url === `${environment.apiUrl}/reservations/me` && r.params.get('status') === 'upcoming'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);
  });

  it('getMyReservations("past") should send GET /api/reservations/me?status=past', () => {
    const mockResponse: MyReservationsResponse = {
      status: 'past',
      reservations: [],
    };

    service.getMyReservations('past').subscribe((res) => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpTesting.expectOne(
      (r) => r.url === `${environment.apiUrl}/reservations/me` && r.params.get('status') === 'past'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);
  });

  it('getMyReservationsByRange(from, to) should send GET /api/reservations/me?from=...&to=...', () => {
    const from = '2030-05-01T00:00:00.000Z';
    const to = '2030-05-31T23:59:59.999Z';
    const mockResponse: MyReservationsRangeResponse = {
      from,
      to,
      reservations: [],
    };

    service.getMyReservationsByRange(from, to).subscribe((res) => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpTesting.expectOne(
      (r) =>
        r.url === `${environment.apiUrl}/reservations/me` &&
        r.params.get('from') === from &&
        r.params.get('to') === to
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);
  });

  it('createReservation(payload) should send POST /api/reservations with exact snake_case payload', () => {
    const payload: CreateReservationPayload = {
      space_id: 'room-42',
      space_type: 'room',
      start_time: '2030-05-15T10:00:00.000Z',
      end_time: '2030-05-15T12:00:00.000Z',
      number_of_people: 2,
    };

    const mockResponse: CreateReservationResponse = {
      reservation: {
        _id: 'res-1',
        client_id: 'client-1',
        space_id: 'room-42',
        reference_code: 'REF-1001',
        space_type: 'room',
        date: '2030-05-15',
        start_time: '2030-05-15T10:00:00.000Z',
        end_time: '2030-05-15T12:00:00.000Z',
        number_of_people: 2,
        unit_price_snapshot: 15,
        total_amount: 30,
        status: 'PENDING',
        pending_expires_at: '2030-05-15T10:10:00.000Z',
        qr_used: false,
      },
    };

    service.createReservation(payload).subscribe((res) => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpTesting.expectOne(`${environment.apiUrl}/reservations`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(mockResponse);
  });
});
