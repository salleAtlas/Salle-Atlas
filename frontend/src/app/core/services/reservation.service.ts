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

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  getMyReservations(status: ReservationTab = 'upcoming'): Observable<MyReservationsResponse> {
    const params = new HttpParams().set('status', status);
    return this.http.get<MyReservationsResponse>(`${this.apiUrl}/reservations/me`, { params });
  }

  getMyReservationsByRange(from: string, to: string): Observable<MyReservationsRangeResponse> {
    const params = new HttpParams().set('from', from).set('to', to);
    return this.http.get<MyReservationsRangeResponse>(`${this.apiUrl}/reservations/me`, { params });
  }
}
