import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { switchMap } from 'rxjs';
import { SpaceService } from '../../../core/services/space.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { PaymentService } from '../../../core/services/payment.service';
import { SpaceType } from '../../../core/models/space.model';

@Component({
  selector: 'app-booking-confirm',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDividerModule,
  ],
  templateUrl: './booking-confirm.component.html',
  styleUrl: './booking-confirm.component.scss',
})
export class BookingConfirmComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private spaceService = inject(SpaceService);
  private reservationService = inject(ReservationService);
  private paymentService = inject(PaymentService);

  spaceId = '';
  spaceType: SpaceType | '' = '';
  date = '';
  start = '';
  duration = 0;

  startTimeIso = '';
  endTimeIso = '';
  endTimeDisplay = '';

  spaceName = '';
  unitPrice = 0;
  maxPeople = 1;
  spaceLoaded = false;

  isLoading = true;
  isSubmitting = false;
  errorMessage = '';

  bookingForm = this.fb.group({
    number_of_people: [1, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParams;
    const rawSpaceId = String(qp['spaceId'] ?? '').trim();
    const rawSpaceType = String(qp['spaceType'] ?? '').trim();
    const rawDate = String(qp['date'] ?? '').trim();
    const rawStart = String(qp['start'] ?? '').trim();
    const parsedDuration = Number(qp['duration']);

    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate);
    const validStart = /^([01]\d|2[0-3]):([0-5]\d)$/.test(rawStart);
    const validType = rawSpaceType === 'room' || rawSpaceType === 'open_space';
    const validDuration = Number.isInteger(parsedDuration) && parsedDuration >= 1;

    if (!rawSpaceId || !validType || !validDate || !validStart || !validDuration) {
      this.errorMessage = 'Invalid or missing booking details. Please select a space from search.';
      this.isLoading = false;
      return;
    }

    const startDateObj = new Date(`${rawDate}T${rawStart}:00.000Z`);
    if (
      Number.isNaN(startDateObj.getTime()) ||
      !startDateObj.toISOString().startsWith(`${rawDate}T${rawStart}:00`)
    ) {
      this.errorMessage = 'Invalid or missing booking details. Please select a space from search.';
      this.isLoading = false;
      return;
    }

    this.spaceId = rawSpaceId;
    this.spaceType = rawSpaceType;
    this.date = rawDate;
    this.start = rawStart;
    this.duration = parsedDuration;

    this.startTimeIso = startDateObj.toISOString();
    this.endTimeIso = new Date(
      startDateObj.getTime() + this.duration * 3600 * 1000
    ).toISOString();
    this.endTimeDisplay = this.endTimeIso.slice(11, 16);

    this.loadSpaceDetails();
  }

  private loadSpaceDetails(): void {
    if (this.spaceType === 'room') {
      this.spaceService.getRoomById(this.spaceId).subscribe({
        next: ({ room }) => {
          this.spaceName = room.name;
          this.unitPrice = room.price_per_hour;
          this.maxPeople = room.capacity;
          this.applyMaxPeopleValidator();
          this.spaceLoaded = true;
          this.isLoading = false;
        },
        error: (err) => {
          this.isLoading = false;
          this.errorMessage = err.error?.error || 'Unable to load room details.';
        },
      });
      return;
    }

    this.spaceService
      .getAvailableSpaces({
        date: this.date,
        start: this.start,
        duration: this.duration,
      })
      .subscribe({
        next: (res) => {
          const openSpace = res.open_space;
          if (!openSpace) {
            this.isLoading = false;
            this.errorMessage = 'Open space is no longer available for this slot.';
            return;
          }
          const availableSeats = openSpace.remaining_seats ?? openSpace.total_seats;
          if (availableSeats < 1) {
            this.isLoading = false;
            this.errorMessage = 'Open space is no longer available for this slot.';
            return;
          }
          this.spaceName = openSpace.name;
          this.unitPrice = openSpace.price_per_hour_per_seat;
          this.maxPeople = availableSeats;
          this.applyMaxPeopleValidator();
          this.spaceLoaded = true;
          this.isLoading = false;
        },
        error: (err) => {
          this.isLoading = false;
          this.errorMessage = err.error?.error || 'Unable to load open space details.';
        },
      });
  }

  private applyMaxPeopleValidator(): void {
    const peopleControl = this.bookingForm.get('number_of_people');
    peopleControl?.setValidators([
      Validators.required,
      Validators.min(1),
      Validators.max(this.maxPeople),
    ]);
    peopleControl?.updateValueAndValidity();
  }

  get backQueryParams(): Record<string, string | number> {
    if (this.date && this.start && this.duration >= 1) {
      return {
        date: this.date,
        start: this.start,
        duration: this.duration,
      };
    }
    return {};
  }

  get spaceBadgeLabel(): string {
    return this.spaceType === 'room' ? 'Private Room' : 'Open Space';
  }

  get estimatedTotal(): number {
    if (this.spaceType === 'room') {
      return this.unitPrice * this.duration;
    }
    const people = Number(this.bookingForm.value.number_of_people) || 1;
    return this.unitPrice * this.duration * people;
  }

  onConfirmAndPay(): void {
    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      return;
    }
    if (!this.spaceId || !this.spaceType || !this.startTimeIso || !this.endTimeIso || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    const numberOfPeople = Number(this.bookingForm.value.number_of_people);

    this.reservationService
      .createReservation({
        space_id: this.spaceId,
        space_type: this.spaceType,
        start_time: this.startTimeIso,
        end_time: this.endTimeIso,
        number_of_people: numberOfPeople,
      })
      .pipe(
        switchMap(({ reservation }) =>
          this.paymentService.createCheckoutSession(reservation._id)
        )
      )
      .subscribe({
        next: (checkout) => {
          this.redirectToCheckout(checkout.checkout_url);
        },
        error: (err) => {
          this.isSubmitting = false;
          this.errorMessage =
            err.error?.error || 'Unable to complete booking. Please try again.';
        },
      });
  }

  redirectToCheckout(url: string): void {
    window.location.href = url;
  }
}
