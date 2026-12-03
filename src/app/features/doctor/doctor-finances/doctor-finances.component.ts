import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Appointment, PaymentMethod, PaymentStatus, VisitType } from '../../../core/models';
import {
  AppointmentService,
  AuthService,
  I18nService,
  ToastService
} from '../../../core/services';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

type PeriodFilter = 'all' | 'today' | 'week' | 'month' | 'custom';

@Component({
  selector: 'app-doctor-finances',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent],
  templateUrl: './doctor-finances.component.html',
  styleUrl: './doctor-finances.component.css'
})
export class DoctorFinancesComponent {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly apptService = inject(AppointmentService);
  private readonly toast = inject(ToastService);

  readonly todayStr = new Date().toISOString().slice(0, 10);
  readonly periods: PeriodFilter[] = ['all', 'today', 'week', 'month', 'custom'];

  readonly period = signal<PeriodFilter>('all');
  readonly fromDate = signal<string>('');
  readonly toDate = signal<string>('');
  readonly statusFilter = signal<PaymentStatus | ''>('');
  readonly methodFilter = signal<PaymentMethod | ''>('');
  readonly visitFilter = signal<VisitType | ''>('');

  private readonly doctorId = computed(() => this.auth.currentUser()?.doctorId || '');
  readonly allDoctorAppts = computed(() => {
    const id = this.doctorId();
    return id ? this.apptService.getByDoctor(id) : [];
  });

  readonly paidAppts = computed(() =>
    this.allDoctorAppts().filter((a) => a.paymentStatus === 'paid')
  );
  readonly totalCollected = computed(() =>
    this.paidAppts().reduce((sum, a) => sum + a.fee, 0)
  );
  readonly paidCount = computed(() => this.paidAppts().length);

  readonly todayCollected = computed(() =>
    this.paidAppts()
      .filter((a) => a.date === this.todayStr)
      .reduce((sum, a) => sum + a.fee, 0)
  );

  readonly pendingAppts = computed(() =>
    this.allDoctorAppts().filter((a) => a.paymentStatus === 'pending' && a.status !== 'cancelled')
  );
  readonly totalPending = computed(() =>
    this.pendingAppts().reduce((sum, a) => sum + a.fee, 0)
  );
  readonly pendingCount = computed(() => this.pendingAppts().length);

  readonly refundedAppts = computed(() =>
    this.allDoctorAppts().filter((a) => a.paymentStatus === 'refunded')
  );
  readonly totalRefunded = computed(() =>
    this.refundedAppts().reduce((sum, a) => sum + a.fee, 0)
  );
  readonly refundedCount = computed(() => this.refundedAppts().length);

  // Payment method breakdown (collected)
  readonly onlinePaid = computed(() =>
    this.paidAppts().filter(
      (a) => (a.paymentMethod === 'online_card' || a.paymentMethod === 'online_wallet') && a.fee > 0
    )
  );
  readonly cashPaid = computed(() =>
    this.paidAppts().filter((a) => a.paymentMethod === 'clinic_cash' && a.fee > 0)
  );
  readonly onlineRevenue = computed(() => this.onlinePaid().reduce((s, a) => s + a.fee, 0));
  readonly cashRevenue = computed(() => this.cashPaid().reduce((s, a) => s + a.fee, 0));
  readonly onlineCount = computed(() => this.onlinePaid().length);
  readonly cashCount = computed(() => this.cashPaid().length);
  readonly onlinePercent = computed(() => {
    const total = this.totalCollected();
    return total > 0 ? Math.round((this.onlineRevenue() / total) * 100) : 0;
  });
  readonly cashPercent = computed(() => {
    const total = this.totalCollected();
    return total > 0 ? Math.round((this.cashRevenue() / total) * 100) : 0;
  });

  // Visit type breakdown
  readonly consultationPaid = computed(() =>
    this.paidAppts().filter((a) => (a.visitType ?? 'consultation') === 'consultation')
  );
  readonly paidFollowUps = computed(() =>
    this.paidAppts().filter((a) => a.visitType === 'follow_up' && a.fee > 0)
  );
  readonly freeFollowUps = computed(() =>
    this.allDoctorAppts().filter(
      (a) => a.visitType === 'follow_up' && a.fee === 0 && a.status !== 'cancelled'
    )
  );
  readonly consultationRevenue = computed(() =>
    this.consultationPaid().reduce((s, a) => s + a.fee, 0)
  );
  readonly consultationCount = computed(() => this.consultationPaid().length);
  readonly paidFollowUpRevenue = computed(() =>
    this.paidFollowUps().reduce((s, a) => s + a.fee, 0)
  );
  readonly paidFollowUpCount = computed(() => this.paidFollowUps().length);
  readonly freeFollowUpCount = computed(() => this.freeFollowUps().length);

  // Filtered ledger
  readonly filteredAppointments = computed(() => {
    const p = this.period();
    const st = this.statusFilter();
    const m = this.methodFilter();
    const v = this.visitFilter();
    const from = this.fromDate();
    const to = this.toDate();

    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().slice(0, 10);
    const monthPrefix = this.todayStr.slice(0, 7);

    return this.allDoctorAppts().filter((a) => {
      if (st && a.paymentStatus !== st) return false;
      if (m && a.paymentMethod !== m) return false;
      if (v && (a.visitType ?? 'consultation') !== v) return false;

      if (p === 'today' && a.date !== this.todayStr) return false;
      if (p === 'week' && a.date < weekAgoStr) return false;
      if (p === 'month' && !a.date.startsWith(monthPrefix)) return false;
      if (p === 'custom') {
        if (from && a.date < from) return false;
        if (to && a.date > to) return false;
      }
      return true;
    });
  });

  readonly filteredPaidTotal = computed(() =>
    this.filteredAppointments()
      .filter((a) => a.paymentStatus === 'paid')
      .reduce((sum, a) => sum + a.fee, 0)
  );

  methodLabel(method: PaymentMethod): string {
    switch (method) {
      case 'online_card':
        return this.i18n.t('book.payOnlineCard');
      case 'online_wallet':
        return this.i18n.t('book.payOnlineWallet');
      case 'clinic_cash':
        return this.i18n.t('book.payClinic');
    }
  }

  async markPaid(appt: Appointment): Promise<void> {
    await this.apptService.markPaymentStatus(appt.id, 'paid');
    this.toast.success(this.i18n.t('payStatus.paid'));
  }

  printReport(): void {
    window.print();
  }

  exportCsv(): void {
    const rows = [
      ['Code', 'Date', 'Time', 'Patient', 'VisitType', 'Method', 'Status', 'Fee', 'Currency'],
      ...this.filteredAppointments().map((a) => [
        a.bookingCode,
        a.date,
        a.time,
        a.patientName,
        a.visitType ?? 'consultation',
        a.paymentMethod,
        a.paymentStatus,
        String(a.fee),
        a.currency
      ])
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clinic-finances-${this.todayStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
