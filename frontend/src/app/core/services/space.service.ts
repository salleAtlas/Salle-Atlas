import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Room } from '../models/room.model';
import { OpenSpace } from '../models/open-space.model';
import { Equipment } from '../models/equipment.model';

export interface SearchSpacesParams {
  date: string;
  start: string;
  duration: number;
  minCapacity?: number | null;
  maxPrice?: number | null;
  equipments?: string[];
}

export interface SearchSlot {
  date: string;
  start: string;
  end: string;
  duration: number;
  start_time: string;
  end_time: string;
}

export interface AvailableSpacesResponse {
  slot: SearchSlot;
  rooms: Room[];
  open_space: OpenSpace | null;
}

export interface PublicOperatingSettings {
  min_duration_hours: number;
  max_duration_hours: number;
  opening_time: string;
  closing_time: string;
  closed_days_of_week: number[];
  specific_closed_dates: string[];
}

export function resolvePhotoUrl(photoPath: string): string {
  if (!photoPath) {
    return '';
  }
  if (photoPath.startsWith('http://') || photoPath.startsWith('https://')) {
    return photoPath;
  }
  const backendOrigin = environment.apiUrl.replace(/\/api\/?$/, '');
  const normalizedPath = photoPath.startsWith('/') ? photoPath : `/${photoPath}`;
  return `${backendOrigin}${normalizedPath}`;
}

@Injectable({
  providedIn: 'root',
})
export class SpaceService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  getPublicSettings(): Observable<{ settings: PublicOperatingSettings }> {
    return this.http.get<{ settings: PublicOperatingSettings }>(
      `${this.apiUrl}/spaces/settings`
    );
  }

  getAvailableSpaces(params: SearchSpacesParams): Observable<AvailableSpacesResponse> {
    let httpParams = new HttpParams()
      .set('date', params.date)
      .set('start', params.start)
      .set('duration', String(params.duration));

    if (params.minCapacity !== undefined && params.minCapacity !== null && params.minCapacity > 0) {
      httpParams = httpParams.set('minCapacity', String(params.minCapacity));
    }
    if (params.maxPrice !== undefined && params.maxPrice !== null && params.maxPrice > 0) {
      httpParams = httpParams.set('maxPrice', String(params.maxPrice));
    }
    if (Array.isArray(params.equipments) && params.equipments.length > 0) {
      httpParams = httpParams.set('equipments', params.equipments.join(','));
    }

    return this.http.get<AvailableSpacesResponse>(`${this.apiUrl}/spaces/available`, {
      params: httpParams,
    });
  }

  getActiveEquipments(): Observable<{ equipments: Equipment[] }> {
    return this.http.get<{ equipments: Equipment[] }>(`${this.apiUrl}/equipments`);
  }

  getRoomById(id: string): Observable<{ room: Room }> {
    return this.http.get<{ room: Room }>(`${this.apiUrl}/rooms/${id}`);
  }

  resolvePhotoUrl(photoPath: string): string {
    return resolvePhotoUrl(photoPath);
  }
}
