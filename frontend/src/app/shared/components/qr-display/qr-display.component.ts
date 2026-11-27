import { Component, Input } from '@angular/core';
import { QrStatus } from '../../../core/models/reservation.model';

@Component({
  selector: 'app-qr-display',
  standalone: true,
  template: `
    <div style="text-align: center;">
      <img [src]="image" alt="QR code" width="250" [style.opacity]="status === 'VALID' ? 1 : 0.3" />
      <p><strong>{{ reference }}</strong></p>
      @if (status === 'VALID') {
        <p style="color: green;">QR valide</p>
      }
      @if (status === 'USED') {
        <p style="color: gray;">QR deja utilise</p>
      }
      @if (status === 'EXPIRED') {
        <p style="color: red;">QR expire</p>
      }
    </div>
  `,
})
export class QrDisplayComponent {
  @Input() image = '';
  @Input() reference = '';
  @Input() status: QrStatus = 'VALID';
}
