import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { BookingConfirmComponent } from './booking-confirm.component';
import { SpaceService } from '../../../core/services/space.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { PaymentService } from '../../../core/services/payment.service';
import { Reservation } from '../../../core/models/reservation.model';

describe('BookingConfirmComponent', () => {
  let spaceServiceSpy: jasmine.SpyObj<SpaceService>;
  let reservationServiceSpy: jasmine.SpyObj<ReservationService>;
  let paymentServiceSpy: jasmine.SpyObj<PaymentService>;

  const mockRoom = {
    _id: 'room-42',
    space_type: 'room' as const,
    name: 'Salle Atlas',
    description: 'Quiet workspace',
    is_active: true,
    capacity: 6,
    price_per_hour: 15,
    photos: [],
    equipments: [],
  };

  const mockReservation: Reservation = {
    _id: 'res-99',
    client_id: 'client-1',
    space_id: 'room-42',
    reference_code: 'REF-0099',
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
  };

  function setup(queryParams: Record<string, string>) {
    return TestBed.configureTestingModule({
      imports: [BookingConfirmComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: SpaceService, useValue: spaceServiceSpy },
        { provide: ReservationService, useValue: reservationServiceSpy },
        { provide: PaymentService, useValue: paymentServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParams,
            },
          },
        },
      ],
    }).compileComponents();
  }

  beforeEach(() => {
    spaceServiceSpy = jasmine.createSpyObj('SpaceService', [
      'getRoomById',
      'getAvailableSpaces',
    ]);
    reservationServiceSpy = jasmine.createSpyObj('ReservationService', ['createReservation']);
    paymentServiceSpy = jasmine.createSpyObj('PaymentService', ['createCheckoutSession']);
  });

  it('should load room details from query params and render room name, slot, and total', async () => {
    spaceServiceSpy.getRoomById.and.returnValue(of({ room: mockRoom }));

    await setup({
      spaceId: 'room-42',
      spaceType: 'room',
      date: '2030-05-15',
      start: '10:00',
      duration: '2',
    });

    const fixture: ComponentFixture<BookingConfirmComponent> = TestBed.createComponent(
      BookingConfirmComponent
    );
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(spaceServiceSpy.getRoomById).toHaveBeenCalledWith('room-42');
    expect(text).toContain('Salle Atlas');
    expect(text).toContain('2030-05-15');
    expect(text).toContain('10:00 → 12:00 UTC (2 h)');
    expect(text).toContain('Total: 30 DT');
  });

  it('should load open space details and scale total with number of people', async () => {
    spaceServiceSpy.getAvailableSpaces.and.returnValue(
      of({
        slot: {
          date: '2030-05-15',
          start: '10:00',
          end: '12:00',
          duration: 2,
          start_time: '2030-05-15T10:00:00.000Z',
          end_time: '2030-05-15T12:00:00.000Z',
        },
        rooms: [],
        open_space: {
          _id: 'os-1',
          space_type: 'open_space',
          name: 'Main Open Space',
          description: 'Shared desks',
          is_active: true,
          total_seats: 20,
          remaining_seats: 5,
          price_per_hour_per_seat: 5,
        },
      })
    );

    await setup({
      spaceId: 'os-1',
      spaceType: 'open_space',
      date: '2030-05-15',
      start: '10:00',
      duration: '2',
    });

    const fixture = TestBed.createComponent(BookingConfirmComponent);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.maxPeople).toBe(5);
    expect(comp.estimatedTotal).toBe(10);

    comp.bookingForm.patchValue({ number_of_people: 3 });
    fixture.detectChanges();

    expect(comp.estimatedTotal).toBe(30);
    expect(fixture.nativeElement.textContent).toContain('Total: 30 DT');
  });

  it('should reject number_of_people exceeding maxPeople via form validation', async () => {
    spaceServiceSpy.getRoomById.and.returnValue(of({ room: mockRoom }));

    await setup({
      spaceId: 'room-42',
      spaceType: 'room',
      date: '2030-05-15',
      start: '10:00',
      duration: '2',
    });

    const fixture = TestBed.createComponent(BookingConfirmComponent);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    comp.bookingForm.patchValue({ number_of_people: 7 });
    fixture.detectChanges();

    expect(comp.bookingForm.invalid).toBeTrue();
    expect(comp.bookingForm.get('number_of_people')?.hasError('max')).toBeTrue();
  });

  it('should create reservation, create checkout session, and redirect on onConfirmAndPay()', async () => {
    spaceServiceSpy.getRoomById.and.returnValue(of({ room: mockRoom }));
    reservationServiceSpy.createReservation.and.returnValue(of({ reservation: mockReservation }));
    paymentServiceSpy.createCheckoutSession.and.returnValue(
      of({
        checkout_url: 'https://checkout.stripe.com/c/pay/cs_test_123',
        session_id: 'cs_test_123',
        payment_id: 'pay-1',
      })
    );

    await setup({
      spaceId: 'room-42',
      spaceType: 'room',
      date: '2030-05-15',
      start: '10:00',
      duration: '2',
    });

    const fixture = TestBed.createComponent(BookingConfirmComponent);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    const redirectSpy = spyOn(comp, 'redirectToCheckout');
    comp.bookingForm.patchValue({ number_of_people: 2 });

    comp.onConfirmAndPay();

    expect(reservationServiceSpy.createReservation).toHaveBeenCalledWith({
      space_id: 'room-42',
      space_type: 'room',
      start_time: '2030-05-15T10:00:00.000Z',
      end_time: '2030-05-15T12:00:00.000Z',
      number_of_people: 2,
    });
    expect(paymentServiceSpy.createCheckoutSession).toHaveBeenCalledWith('res-99');
    expect(redirectSpy).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/cs_test_123');
  });

  it('should display error banner when createReservation returns 409 Conflict', async () => {
    spaceServiceSpy.getRoomById.and.returnValue(of({ room: mockRoom }));
    reservationServiceSpy.createReservation.and.returnValue(
      throwError(() => ({
        status: 409,
        error: { error: 'This room is already booked for the selected time slot.' },
      }))
    );

    await setup({
      spaceId: 'room-42',
      spaceType: 'room',
      date: '2030-05-15',
      start: '10:00',
      duration: '2',
    });

    const fixture = TestBed.createComponent(BookingConfirmComponent);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    comp.onConfirmAndPay();
    fixture.detectChanges();

    expect(comp.isSubmitting).toBeFalse();
    expect(comp.errorMessage).toBe('This room is already booked for the selected time slot.');
    expect(fixture.nativeElement.textContent).toContain(
      'This room is already booked for the selected time slot.'
    );
    expect(paymentServiceSpy.createCheckoutSession).not.toHaveBeenCalled();
  });

  it('should display error banner when required query params are missing', async () => {
    await setup({ spaceId: 'room-42' });

    const fixture = TestBed.createComponent(BookingConfirmComponent);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.isLoading).toBeFalse();
    expect(comp.errorMessage).toBe(
      'Invalid or missing booking details. Please select a space from search.'
    );
    expect(fixture.nativeElement.textContent).toContain(
      'Invalid or missing booking details. Please select a space from search.'
    );
    expect(spaceServiceSpy.getRoomById).not.toHaveBeenCalled();
  });

  it('should display error banner when open_space has 0 remaining seats', async () => {
    spaceServiceSpy.getAvailableSpaces.and.returnValue(
      of({
        slot: {
          date: '2030-05-15',
          start: '10:00',
          end: '12:00',
          duration: 2,
          start_time: '2030-05-15T10:00:00.000Z',
          end_time: '2030-05-15T12:00:00.000Z',
        },
        rooms: [],
        open_space: {
          _id: 'os-1',
          space_type: 'open_space',
          name: 'Main Open Space',
          description: 'Shared desks',
          is_active: true,
          total_seats: 20,
          remaining_seats: 0,
          price_per_hour_per_seat: 5,
        },
      })
    );

    await setup({
      spaceId: 'os-1',
      spaceType: 'open_space',
      date: '2030-05-15',
      start: '10:00',
      duration: '2',
    });

    const fixture = TestBed.createComponent(BookingConfirmComponent);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.isLoading).toBeFalse();
    expect(comp.spaceLoaded).toBeFalse();
    expect(comp.errorMessage).toBe('Open space is no longer available for this slot.');
  });
});
