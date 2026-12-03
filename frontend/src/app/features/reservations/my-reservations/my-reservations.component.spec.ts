import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MyReservationsComponent } from './my-reservations.component';
import {
  ReservationService,
  ClientReservationItem,
} from '../../../core/services/reservation.service';

describe('MyReservationsComponent', () => {
  let component: MyReservationsComponent;
  let fixture: ComponentFixture<MyReservationsComponent>;
  let reservationServiceSpy: jasmine.SpyObj<ReservationService>;

  const upcomingItem: ClientReservationItem = {
    _id: 'res-up-1',
    client_id: 'cli-1',
    space_id: { _id: 'sp-1', name: 'Salle Atlas', space_type: 'room' },
    reference_code: 'RES-UP-001',
    space_type: 'room',
    date: '2030-05-15',
    start_time: '2030-05-15T10:00:00.000Z',
    end_time: '2030-05-15T12:00:00.000Z',
    number_of_people: 4,
    unit_price_snapshot: 15,
    total_amount: 30,
    status: 'CONFIRMED',
    pending_expires_at: '2030-05-15T09:10:00.000Z',
    qr_used: false,
    qr_used_at: null,
    qr_status: 'VALID',
  };

  const pastItem: ClientReservationItem = {
    _id: 'res-past-1',
    client_id: 'cli-1',
    space_id: { _id: 'sp-2', name: 'Open Space', space_type: 'open_space' },
    reference_code: 'RES-PAST-001',
    space_type: 'open_space',
    date: '2024-05-10',
    start_time: '2024-05-10T09:00:00.000Z',
    end_time: '2024-05-10T11:00:00.000Z',
    number_of_people: 2,
    unit_price_snapshot: 10,
    total_amount: 40,
    status: 'CONFIRMED',
    pending_expires_at: '2024-05-10T08:10:00.000Z',
    qr_used: true,
    qr_used_at: '2024-05-10T09:05:00.000Z',
    qr_status: 'USED',
  };

  beforeEach(async () => {
    reservationServiceSpy = jasmine.createSpyObj('ReservationService', ['getMyReservations']);
    reservationServiceSpy.getMyReservations.and.returnValue(
      of({ status: 'upcoming', reservations: [upcomingItem] })
    );

    await TestBed.configureTestingModule({
      imports: [MyReservationsComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: ReservationService, useValue: reservationServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MyReservationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load upcoming reservations on init and render card details and QR link', () => {
    expect(reservationServiceSpy.getMyReservations).toHaveBeenCalledWith('upcoming');
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Salle Atlas');
    expect(text).toContain('RES-UP-001');
    expect(text).toContain('30 DT');
    expect(text).toContain('Valid QR');

    const link: HTMLAnchorElement | null = fixture.nativeElement.querySelector(
      'a[href="/reservations/res-up-1"]'
    );
    expect(link).not.toBeNull();
  });

  it('should load past reservations when switching to Past tab', () => {
    reservationServiceSpy.getMyReservations.and.returnValue(
      of({ status: 'past', reservations: [pastItem] })
    );

    component.onTabChange(1);
    fixture.detectChanges();

    expect(reservationServiceSpy.getMyReservations).toHaveBeenCalledWith('past');
    expect(component.activeTab).toBe('past');
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Open Space');
    expect(text).toContain('RES-PAST-001');
    expect(text).toContain('Used');
  });

  it('should show empty state message when no reservations exist', () => {
    reservationServiceSpy.getMyReservations.and.returnValue(
      of({ status: 'upcoming', reservations: [] })
    );

    component.onTabChange(0);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No upcoming reservations');
  });

  it('should display error banner on service failure', () => {
    reservationServiceSpy.getMyReservations.and.returnValue(
      throwError(() => ({ status: 500, error: { error: 'Server error loading reservations' } }))
    );

    component.onTabChange(1);
    fixture.detectChanges();

    expect(component.isLoading).toBeFalse();
    expect(component.errorMessage).toBe('Server error loading reservations');
    expect(fixture.nativeElement.textContent).toContain('Server error loading reservations');
  });
});
