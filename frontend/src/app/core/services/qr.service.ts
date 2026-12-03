import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { QrStatus } from '../models/reservation.model';

export interface QrInfo {
  reservation_id: string;
  reference_code: string;
  date: string;
  start_time: string;
  end_time: string;
  qr_status: QrStatus;
  qr_used_at: string | null;
  image: string;
}

@Injectable({ providedIn: 'root' })
export class QrService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/reservations`;

  getQr(id: string): Observable<{ qr: QrInfo }> {
    return this.http.get<{ qr: QrInfo }>(`${this.apiUrl}/${id}/qr`);
  }

  downloadPng(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/qr.png`, { responseType: 'blob' });
  }

  downloadPdf(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/qr.pdf`, { responseType: 'blob' });
  }
}
