import { Component, Input, inject } from '@angular/core';
import { AppointmentStatus, PaymentStatus } from '../../../core/models';
import { I18nService } from '../../../core/services';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.css'
})
export class StatusBadgeComponent {
  readonly i18n = inject(I18nService);

  @Input() appointmentStatus?: AppointmentStatus;
  @Input() paymentStatus?: PaymentStatus;

  apptBadgeClasses(): string {
    switch (this.appointmentStatus) {
      case 'confirmed':
        return 'bg-sky-100 text-sky-800';
      case 'checked_in':
        return 'bg-indigo-100 text-indigo-800';
      case 'in_progress':
        return 'bg-amber-100 text-amber-800';
      case 'completed':
        return 'bg-emerald-100 text-emerald-800';
      case 'cancelled':
        return 'bg-rose-100 text-rose-800';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  }

  payBadgeClasses(): string {
    switch (this.paymentStatus) {
      case 'paid':
        return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200';
      case 'refunded':
        return 'bg-purple-50 text-purple-700 ring-1 ring-purple-200';
      default:
        return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200';
    }
  }
}
