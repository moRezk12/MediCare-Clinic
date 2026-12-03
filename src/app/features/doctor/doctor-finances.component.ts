import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Appointment, PaymentMethod, PaymentStatus, VisitType } from '../../core/models';
import {
  AppointmentService,
  AuthService,
  I18nService,
  ToastService
} from '../../core/services';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

type PeriodFilter = 'all' | 'today' | 'week' | 'month' | 'custom';

@Component({
  selector: 'app-doctor-finances',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent],
  template: `
    <div class="mx-auto w-full max-w-7xl min-w-0 px-3 sm:px-6 py-5 sm:py-7 space-y-6">
      <!-- Header + Export Actions -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('fin.title') }}</h1>
          <p class="text-xs text-slate-500 mt-1">{{ i18n.t('fin.subtitle') }}</p>
        </div>

        <div class="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            (click)="exportCsv()"
            class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            ⬇ {{ i18n.t('fin.exportCsv') }}
          </button>
          <button
            type="button"
            (click)="printReport()"
            class="rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 cursor-pointer"
          >
            🖨 {{ i18n.t('common.printPdf') }}
          </button>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="rounded-3xl bg-gradient-to-br from-teal-600 to-emerald-700 p-5 text-white shadow-md">
          <p class="text-xs font-bold text-teal-100">{{ i18n.t('fin.totalCollected') }}</p>
          <p class="mt-2 text-3xl font-extrabold">
            {{ totalCollected() }} <span class="text-sm font-bold">{{ i18n.t('common.currency') }}</span>
          </p>
          <p class="mt-1 text-[11px] text-teal-100">
            {{ paidCount() }} {{ i18n.t('fin.paidVisits') }}
          </p>
        </div>

        <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <p class="text-xs font-bold text-slate-500">{{ i18n.t('fin.todayRevenue') }}</p>
          <p class="mt-2 text-3xl font-extrabold text-slate-900">
            {{ todayCollected() }} <span class="text-sm font-bold text-slate-500">{{ i18n.t('common.currency') }}</span>
          </p>
          <p class="mt-1 text-[11px] text-emerald-700 font-semibold">
            {{ todayStr }}
          </p>
        </div>

        <div class="rounded-3xl border border-amber-200 bg-amber-50/50 p-5 shadow-xs">
          <p class="text-xs font-bold text-amber-900">{{ i18n.t('fin.pendingCash') }}</p>
          <p class="mt-2 text-3xl font-extrabold text-amber-800">
            {{ totalPending() }} <span class="text-sm font-bold">{{ i18n.t('common.currency') }}</span>
          </p>
          <p class="mt-1 text-[11px] text-amber-700 font-semibold">
            {{ pendingCount() }} {{ i18n.t('fin.awaitingCollection') }}
          </p>
        </div>

        <div class="rounded-3xl border border-purple-200 bg-purple-50/40 p-5 shadow-xs">
          <p class="text-xs font-bold text-purple-900">{{ i18n.t('fin.refundedTotal') }}</p>
          <p class="mt-2 text-3xl font-extrabold text-purple-800">
            {{ totalRefunded() }} <span class="text-sm font-bold">{{ i18n.t('common.currency') }}</span>
          </p>
          <p class="mt-1 text-[11px] text-purple-700 font-semibold">
            {{ refundedCount() }} {{ i18n.t('fin.cancelledPaid') }}
          </p>
        </div>
      </div>

      <!-- Breakdown Cards: Payment Methods & Visit Types -->
      <div class="grid gap-5 lg:grid-cols-2">
        <!-- Payment Method Breakdown -->
        <div class="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 class="text-sm font-extrabold text-slate-900">{{ i18n.t('fin.byPaymentMethod') }}</h2>

          <div class="space-y-3">
            <div>
              <div class="flex justify-between text-xs font-bold mb-1">
                <span class="text-slate-700">💳 {{ i18n.t('fin.onlinePayments') }}</span>
                <span class="text-teal-700">{{ onlineRevenue() }} {{ i18n.t('common.currency') }} ({{ onlineCount() }})</span>
              </div>
              <div class="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full rounded-full bg-teal-600 transition-all" [style.width.%]="onlinePercent()"></div>
              </div>
            </div>

            <div>
              <div class="flex justify-between text-xs font-bold mb-1">
                <span class="text-slate-700">💵 {{ i18n.t('fin.clinicCashPayments') }}</span>
                <span class="text-sky-700">{{ cashRevenue() }} {{ i18n.t('common.currency') }} ({{ cashCount() }})</span>
              </div>
              <div class="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div class="h-full rounded-full bg-sky-600 transition-all" [style.width.%]="cashPercent()"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Visit Type Breakdown -->
        <div class="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 class="text-sm font-extrabold text-slate-900">{{ i18n.t('fin.byVisitType') }}</h2>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div class="rounded-2xl bg-sky-50 p-3 border border-sky-100">
              <p class="text-[11px] font-bold text-sky-800">{{ i18n.t('visit.consultation') }}</p>
              <p class="mt-1 text-lg font-extrabold text-slate-900">{{ consultationRevenue() }} {{ i18n.t('common.currency') }}</p>
              <p class="text-[10px] text-slate-500">{{ consultationCount() }} {{ i18n.t('fin.visits') }}</p>
            </div>
            <div class="rounded-2xl bg-emerald-50 p-3 border border-emerald-100">
              <p class="text-[11px] font-bold text-emerald-800">{{ i18n.t('visit.followUp') }} ({{ i18n.t('payStatus.paid') }})</p>
              <p class="mt-1 text-lg font-extrabold text-slate-900">{{ paidFollowUpRevenue() }} {{ i18n.t('common.currency') }}</p>
              <p class="text-[10px] text-slate-500">{{ paidFollowUpCount() }} {{ i18n.t('fin.visits') }}</p>
            </div>
            <div class="rounded-2xl bg-slate-50 p-3 border border-slate-200">
              <p class="text-[11px] font-bold text-slate-700">{{ i18n.t('visit.followUp') }} ({{ i18n.t('visit.free') }})</p>
              <p class="mt-1 text-lg font-extrabold text-emerald-700">0 {{ i18n.t('common.currency') }}</p>
              <p class="text-[10px] text-slate-500">{{ freeFollowUpCount() }} {{ i18n.t('fin.visits') }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Filters & Period Selection -->
      <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 no-print">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap gap-1.5">
            @for (p of periods; track p) {
              <button
                type="button"
                (click)="period.set(p)"
                class="rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer"
                [class]="period() === p ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
              >
                {{ i18n.t('fin.period_' + p) }}
              </button>
            }
          </div>

          <div class="rounded-xl bg-teal-50 border border-teal-200 px-4 py-2 text-xs font-extrabold text-teal-900">
            {{ i18n.t('fin.filteredTotal') }}:
            <span class="text-base mx-1">{{ filteredPaidTotal() }}</span>
            {{ i18n.t('common.currency') }}
          </div>
        </div>

        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          @if (period() === 'custom') {
            <input type="date" [ngModel]="fromDate()" (ngModelChange)="fromDate.set($event)" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
            <input type="date" [ngModel]="toDate()" (ngModelChange)="toDate.set($event)" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" />
          }

          <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold">
            <option value="">{{ i18n.t('common.all') }} ({{ i18n.t('fin.paymentStatus') }})</option>
            <option value="paid">{{ i18n.t('payStatus.paid') }}</option>
            <option value="pending">{{ i18n.t('payStatus.pending') }}</option>
            <option value="refunded">{{ i18n.t('payStatus.refunded') }}</option>
          </select>

          <select [ngModel]="methodFilter()" (ngModelChange)="methodFilter.set($event)" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold">
            <option value="">{{ i18n.t('common.all') }} ({{ i18n.t('book.paymentMethod') }})</option>
            <option value="online_card">{{ i18n.t('book.payOnlineCard') }}</option>
            <option value="online_wallet">{{ i18n.t('book.payOnlineWallet') }}</option>
            <option value="clinic_cash">{{ i18n.t('book.payClinic') }}</option>
          </select>

          <select [ngModel]="visitFilter()" (ngModelChange)="visitFilter.set($event)" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold">
            <option value="">{{ i18n.t('common.all') }} ({{ i18n.t('visit.type') }})</option>
            <option value="consultation">{{ i18n.t('visit.consultation') }}</option>
            <option value="follow_up">{{ i18n.t('visit.followUp') }}</option>
          </select>
        </div>
      </div>

      <!-- Transactions Ledger (Self-contained horizontal & vertical scroll on small screens) -->
      <div class="min-w-0 w-full rounded-3xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div class="border-b border-slate-100 px-4 sm:px-6 py-4 flex items-center justify-between gap-2">
          <h2 class="text-base font-extrabold text-slate-900">
            {{ i18n.t('fin.ledgerTitle') }} ({{ filteredAppointments().length }})
          </h2>
          <span class="md:hidden text-[11px] font-semibold text-slate-400">
            {{ i18n.lang() === 'ar' ? '↔ اسحب الجدول' : '↔ Scroll table' }}
          </span>
        </div>

        <div class="w-full max-w-full overflow-x-auto max-h-[460px] overflow-y-auto">
          <table class="w-full min-w-[820px] text-start text-xs">
            <thead class="sticky top-0 z-10 bg-slate-50 text-slate-600 font-extrabold border-b border-slate-200 shadow-2xs">
              <tr>
                <th class="px-4 py-3 text-start whitespace-nowrap">#</th>
                <th class="px-4 py-3 text-start whitespace-nowrap">{{ i18n.t('book.selectDate') }}</th>
                <th class="px-4 py-3 text-start whitespace-nowrap">{{ i18n.lang() === 'ar' ? 'المريض' : 'Patient' }}</th>
                <th class="px-4 py-3 text-start whitespace-nowrap">{{ i18n.t('visit.type') }}</th>
                <th class="px-4 py-3 text-start whitespace-nowrap">{{ i18n.t('book.paymentMethod') }}</th>
                <th class="px-4 py-3 text-start whitespace-nowrap">{{ i18n.t('fin.paymentStatus') }}</th>
                <th class="px-4 py-3 text-start whitespace-nowrap">{{ i18n.t('auth.fee') }}</th>
                <th class="px-4 py-3 text-start whitespace-nowrap no-print">{{ i18n.t('common.actions') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (appt of filteredAppointments(); track appt.id) {
                <tr class="hover:bg-slate-50/70">
                  <td class="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">{{ appt.bookingCode }}</td>
                  <td class="px-4 py-3 font-semibold text-slate-700 whitespace-nowrap">{{ appt.date }} • {{ appt.time }}</td>
                  <td class="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">{{ appt.patientName }}</td>
                  <td class="px-4 py-3 whitespace-nowrap">
                    <span
                      class="rounded-lg px-2 py-0.5 text-[11px] font-bold"
                      [class]="appt.visitType === 'follow_up' ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'"
                    >
                      {{ appt.visitType === 'follow_up' ? i18n.t('visit.followUp') : i18n.t('visit.consultation') }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {{ methodLabel(appt.paymentMethod) }}
                    @if (appt.paymentRef) {
                      <span class="block text-[10px] text-slate-400">{{ appt.paymentRef }}</span>
                    }
                  </td>
                  <td class="px-4 py-3 whitespace-nowrap">
                    <app-status-badge [paymentStatus]="appt.paymentStatus" />
                  </td>
                  <td class="px-4 py-3 font-extrabold text-teal-700 whitespace-nowrap">
                    {{ appt.fee === 0 ? i18n.t('visit.free') : appt.fee + ' ' + i18n.t('common.currency') }}
                  </td>
                  <td class="px-4 py-3 whitespace-nowrap no-print">
                    @if (appt.paymentStatus === 'pending' && appt.status !== 'cancelled') {
                      <button
                        type="button"
                        (click)="markPaid(appt)"
                        class="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        {{ i18n.t('rec.collectCash') }}
                      </button>
                    } @else {
                      <span class="text-slate-300">—</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="8" class="px-4 py-10 text-center text-slate-500">
                    {{ i18n.t('common.noData') }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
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
