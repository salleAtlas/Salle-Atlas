import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Reservation } from '../models/reservation.model';

export type ReservationTab = 'upcoming' | 'past';

export interface PopulatedSpaceSummary {
  _id: string;
  name: string;
  space_type: 'room' | 'open_space';
}

export interface ClientReservationItem extends Omit<Reservation, 'space_id'> {
  space_id: PopulatedSpaceSummary | string;
}

export interface MyReservationsResponse {
  status: ReservationTab;
  reservations: ClientReservationItem[];
}

export interface MyReservationsRangeResponse {
  from: string;
  to: string;
  reservations: ClientReservationItem[];
}

export interface CreateReservationPayload {
  space_id: string;
  space_type: 'room' | 'open_space';
  start_time: string;
  end_time: string;
  number_of_people: number;
}

export interface CreateReservationResponse {
  reservation: Reservation;
}

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  createReservation(payload: CreateReservationPayload): Observable<CreateReservationResponse> {
    return this.http.post<CreateReservationResponse>(`${this.apiUrl}/reservations`, payload);
  }

  getMyReservations(status: ReservationTab = 'upcoming'): Observable<MyReservationsResponse> {
    const params = new HttpParams().set('status', status);
    return this.http.get<MyReservationsResponse>(`${this.apiUrl}/reservations/me`, { params });
  }

  getMyReservationsByRange(from: string, to: string): Observable<MyReservationsRangeResponse> {
    const params = new HttpParams().set('from', from).set('to', to);
    return this.http.get<MyReservationsRangeResponse>(`${this.apiUrl}/reservations/me`, { params });
  }
}
