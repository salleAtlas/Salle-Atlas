import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MyCalendarComponent } from './my-calendar.component';
import {
  ReservationService,
  ClientReservationItem,
} from '../../../core/services/reservation.service';

describe('MyCalendarComponent', () => {
  let component: MyCalendarComponent;
  let fixture: ComponentFixture<MyCalendarComponent>;
  let reservationServiceSpy: jasmine.SpyObj<ReservationService>;

  const makeReservation = (overrides: Partial<ClientReservationItem> = {}): ClientReservationItem => ({
    _id: 'res-cal-1',
    client_id: 'cli-1',
    space_id: { _id: 'sp-1', name: 'Salle Atlas', space_type: 'room' },
    reference_code: 'RES-CAL-001',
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
    ...overrides,
  });

  beforeEach(async () => {
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date('2030-05-15T12:00:00.000Z'));

    reservationServiceSpy = jasmine.createSpyObj('ReservationService', ['getMyReservationsByRange']);
    reservationServiceSpy.getMyReservationsByRange.and.returnValue(
      of({
        from: '2030-04-29T00:00:00.000Z',
        to: '2030-06-02T23:59:59.999Z',
        reservations: [makeReservation()],
      })
    );

    await TestBed.configureTestingModule({
      imports: [MyCalendarComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: ReservationService, useValue: reservationServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MyCalendarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
  });

  it('should fetch reservations for visible month range on init and render booking link', () => {
    expect(reservationServiceSpy.getMyReservationsByRange).toHaveBeenCalledWith(
      '2030-04-29T00:00:00.000Z',
      '2030-06-02T23:59:59.999Z'
    );
    expect(component.periodLabel).toBe('May 2030');

    const cell = component.days.find((d) => d.dateStr === '2030-05-15');
    expect(cell?.reservations.length).toBe(1);

    const pill: HTMLAnchorElement | null = fixture.nativeElement.querySelector(
      'a[href="/reservations/res-cal-1"]'
    );
    expect(pill).not.toBeNull();
    expect(pill?.textContent).toContain('10:00');
    expect(pill?.textContent).toContain('Salle Atlas');
  });

  it('should switch to 7-day week view on onViewModeChange("week") and re-fetch', () => {
    reservationServiceSpy.getMyReservationsByRange.calls.reset();
    reservationServiceSpy.getMyReservationsByRange.and.returnValue(
      of({
        from: '2030-05-13T00:00:00.000Z',
        to: '2030-05-19T23:59:59.999Z',
        reservations: [makeReservation()],
      })
    );

    component.onViewModeChange('week');
    fixture.detectChanges();

    expect(component.viewMode).toBe('week');
    expect(component.days.length).toBe(7);
    expect(component.periodLabel).toBe('13 May – 19 May 2030');
    expect(reservationServiceSpy.getMyReservationsByRange).toHaveBeenCalledWith(
      '2030-05-13T00:00:00.000Z',
      '2030-05-19T23:59:59.999Z'
    );
    expect(fixture.nativeElement.querySelectorAll('.week-day-card').length).toBe(7);
  });

  it('should advance and rewind periods with nextPeriod() and previousPeriod()', () => {
    reservationServiceSpy.getMyReservationsByRange.calls.reset();

    component.nextPeriod();
    fixture.detectChanges();
    expect(component.periodLabel).toBe('June 2030');
    expect(reservationServiceSpy.getMyReservationsByRange).toHaveBeenCalledTimes(1);

    component.previousPeriod();
    fixture.detectChanges();
    expect(component.periodLabel).toBe('May 2030');
    expect(reservationServiceSpy.getMyReservationsByRange).toHaveBeenCalledTimes(2);
  });

  it('should display error banner on service failure', () => {
    reservationServiceSpy.getMyReservationsByRange.and.returnValue(
      throwError(() => ({ status: 500, error: { error: 'Calendar service unavailable' } }))
    );

    component.nextPeriod();
    fixture.detectChanges();

    expect(component.isLoading).toBeFalse();
    expect(component.errorMessage).toBe('Calendar service unavailable');
    expect(fixture.nativeElement.textContent).toContain('Calendar service unavailable');
  });
});
