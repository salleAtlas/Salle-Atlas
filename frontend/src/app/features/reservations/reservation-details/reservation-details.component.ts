import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { QrService, QrInfo } from '../../../core/services/qr.service';
import { QrDisplayComponent } from '../../../shared/components/qr-display/qr-display.component';

@Component({
  selector: 'app-reservation-details',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, QrDisplayComponent],
  templateUrl: './reservation-details.component.html',
})
export class ReservationDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private qrService = inject(QrService);

  id = '';
  qr: QrInfo | null = null;
  errorMessage = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    this.qrService.getQr(this.id).subscribe({
      next: (res) => (this.qr = res.qr),
      error: (err) => (this.errorMessage = err.error?.error || 'Impossible de charger le QR code'),
    });
  }

  downloadPng(): void {
    this.qrService.downloadPng(this.id).subscribe((blob) => this.saveFile(blob, 'png'));
  }

  downloadPdf(): void {
    this.qrService.downloadPdf(this.id).subscribe((blob) => this.saveFile(blob, 'pdf'));
  }

  private saveFile(blob: Blob, extension: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `qr-${this.qr?.reference_code}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
