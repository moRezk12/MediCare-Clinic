import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Appointment, PaymentMethod, VisitType } from '../../core/models';
import {
  AppointmentService,
  AuthService,
  ClinicService,
  I18nService,
  StaffService,
  ToastService
} from '../../core/services';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-receptionist-desk',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-7 sm:px-6 space-y-6">
      <!-- Desk Header & Active Permissions -->
      <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('nav.receptionDesk') }}</h1>
            <p class="text-xs text-slate-500 mt-0.5">{{ i18n.pick(clinic()?.name) }}</p>
          </div>

          @if (auth.hasPermission('create_walkin_booking')) {
            <button
              type="button"
              (click)="openWalkinModal()"
              class="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-teal-700 cursor-pointer"
            >
              + {{ i18n.t('rec.walkinBtn') }}
            </button>
          } @else {
            <span class="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500">
              🔒 {{ i18n.t('rec.noPermission') }}
            </span>
          }
        </div>

        <!-- Permission Badges -->
        <div class="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          @for (perm of allPermissions; track perm) {
            <span
              class="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold"
              [class]="auth.hasPermission(perm) ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-400 line-through'"
            >
              {{ auth.hasPermission(perm) ? '✓' : '✕' }} {{ i18n.t('perm.' + perm) }}
            </span>
          }
        </div>
      </div>

      @if (!auth.hasPermission('view_appointments')) {
        <div class="rounded-3xl border border-rose-200 bg-rose-50 p-10 text-center text-sm font-bold text-rose-800">
          🔒 {{ i18n.t('rec.noPermission') }}
        </div>
      } @else {
        <!-- Filters (Single Clinic mode: search + status; multi-doctor filter commented out) -->
        <div class="grid sm:grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <input
            type="text"
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
            [placeholder]="i18n.t('common.search')"
            class="rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />

          <!-- MULTI-DOCTOR FILTER COMMENTED OUT FOR SINGLE CLINIC MODE
          <select [ngModel]="doctorFilter()" (ngModelChange)="doctorFilter.set($event)" class="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium">
            <option value="">{{ i18n.t('common.all') }} ({{ i18n.lang() === 'ar' ? 'كل الأطباء' : 'All Doctors' }})</option>
            @for (doc of clinicDoctors(); track doc.id) {
              <option [value]="doc.id">{{ i18n.pick(doc.name) }}</option>
            }
          </select>
          -->

          <select
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event)"
            class="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium"
          >
            <option value="">{{ i18n.t('common.all') }}</option>
            <option value="confirmed">{{ i18n.t('status.confirmed') }}</option>
            <option value="checked_in">{{ i18n.t('status.checked_in') }}</option>
            <option value="in_progress">{{ i18n.t('status.in_progress') }}</option>
            <option value="completed">{{ i18n.t('status.completed') }}</option>
            <option value="cancelled">{{ i18n.t('status.cancelled') }}</option>
          </select>
        </div>

        <!-- Appointments Table / Cards -->
        <div class="space-y-3">
          @for (appt of filteredAppointments(); track appt.id) {
            <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-extrabold text-white">
                    #{{ appt.bookingCode }}
                  </span>
                  <span
                    class="rounded-lg px-2 py-0.5 text-[11px] font-bold"
                    [class]="appt.visitType === 'follow_up' ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'"
                  >
                    {{ appt.visitType === 'follow_up' ? i18n.t('visit.followUp') : i18n.t('visit.consultation') }}
                  </span>
                  @if (appt.queueNumber) {
                    <span class="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                      Q#{{ appt.queueNumber }}
                    </span>
                  }
                  <app-status-badge
                    [appointmentStatus]="appt.status"
                    [paymentStatus]="appt.paymentStatus"
                  />
                </div>
                <h3 class="font-extrabold text-slate-900 text-base">{{ appt.patientName }}</h3>
                <p class="text-xs text-slate-500">
                  {{ i18n.pick(appt.doctorName) }} • {{ appt.date }} {{ appt.time }} •
                  @if (auth.hasPermission('view_patient_contact')) {
                    <span class="font-bold text-slate-700">{{ appt.patientPhone }}</span>
                  } @else {
                    <span class="text-slate-400">010-XXXX-XXXX</span>
                  }
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                @if (auth.hasPermission('checkin_patient') && appt.status === 'confirmed') {
                  <button
                    type="button"
                    (click)="checkIn(appt)"
                    class="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    {{ i18n.t('rec.checkIn') }}
                  </button>
                }

                @if (auth.hasPermission('collect_payment') && appt.paymentStatus === 'pending' && appt.status !== 'cancelled') {
                  <button
                    type="button"
                    (click)="collectCash(appt)"
                    class="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    💵 {{ i18n.t('rec.collectCash') }} ({{ appt.fee }})
                  </button>
                }

                @if (auth.hasPermission('cancel_reschedule') && appt.status !== 'cancelled' && appt.status !== 'completed') {
                  <button
                    type="button"
                    (click)="cancelByReception(appt)"
                    class="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    {{ i18n.t('appt.cancelBooking') }}
                  </button>
                }
              </div>
            </div>
          } @empty {
            <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              {{ i18n.t('common.noData') }}
            </div>
          }
        </div>
      }
    </div>

    <!-- Walk-in Booking Modal -->
    @if (showWalkin()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4">
          <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.t('rec.walkinBtn') }}</h3>

          <div class="grid sm:grid-cols-2 gap-3">
            <input type="text" [(ngModel)]="walkin.patientName" [placeholder]="i18n.lang() === 'ar' ? 'اسم المريض' : 'Patient Name'" class="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
            <input type="tel" [(ngModel)]="walkin.patientPhone" [placeholder]="i18n.t('auth.phone')" class="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>

          <div>
            <!-- MULTI-DOCTOR SELECT COMMENTED OUT FOR SINGLE CLINIC MODE
            <select [ngModel]="walkinDoctorId()" (ngModelChange)="walkinDoctorId.set($event); walkinTime.set('')" class="rounded-xl border border-slate-200 px-3 py-2 text-sm">
              @for (doc of clinicDoctors(); track doc.id) {
                <option [value]="doc.id">{{ i18n.pick(doc.name) }}</option>
              }
            </select>
            -->
            <input type="date" [ngModel]="walkinDate()" (ngModelChange)="walkinDate.set($event); walkinTime.set('')" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">{{ i18n.t('book.availableSlots') }}</label>
            <div class="grid grid-cols-4 gap-2 max-h-36 overflow-y-auto">
              @for (slot of walkinSlots(); track slot.time) {
                <button
                  type="button"
                  [disabled]="!slot.isAvailable"
                  (click)="walkinTime.set(slot.time)"
                  class="rounded-xl py-1.5 text-xs font-bold"
                  [class]="!slot.isAvailable ? 'bg-slate-100 text-slate-400 line-through' : walkinTime() === slot.time ? 'bg-teal-600 text-white cursor-pointer' : 'border border-slate-200 cursor-pointer'"
                >
                  {{ slot.time }}
                </button>
              }
            </div>
          </div>

          <div class="grid sm:grid-cols-2 gap-3">
            <select [(ngModel)]="walkin.visitType" class="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold">
              <option value="consultation">{{ i18n.t('visit.consultation') }}</option>
              <option value="follow_up">{{ i18n.t('visit.followUp') }}</option>
            </select>
            <select [(ngModel)]="walkin.paymentMethod" class="rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <option value="clinic_cash">{{ i18n.t('book.payClinic') }}</option>
              <option value="online_card">{{ i18n.t('book.payOnlineCard') }}</option>
            </select>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button type="button" (click)="showWalkin.set(false)" class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer">
              {{ i18n.t('common.cancel') }}
            </button>
            <button
              type="button"
              [disabled]="!walkin.patientName || !walkinTime()"
              (click)="submitWalkin()"
              class="rounded-xl bg-teal-600 px-5 py-2 text-xs font-extrabold text-white disabled:opacity-40 cursor-pointer"
            >
              {{ i18n.t('book.confirmBooking') }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class ReceptionistDeskComponent {
  readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);
  private readonly clinicService = inject(ClinicService);
  private readonly apptService = inject(AppointmentService);
  private readonly staffService = inject(StaffService);
  private readonly toast = inject(ToastService);

  readonly allPermissions = this.staffService.allPermissions;
  readonly search = signal('');
  readonly doctorFilter = signal('');
  readonly statusFilter = signal('');

  readonly showWalkin = signal(false);
  readonly walkinDoctorId = signal('');
  readonly walkinDate = signal(new Date().toISOString().slice(0, 10));
  readonly walkinTime = signal('');

  walkin = {
    patientName: '',
    patientPhone: '',
    visitType: 'consultation' as VisitType,
    paymentMethod: 'clinic_cash' as PaymentMethod
  };

  readonly clinicId = computed(() => this.auth.currentUser()?.clinicId || '');
  readonly clinic = computed(() =>
    this.clinicId() ? this.clinicService.getClinicById(this.clinicId()) : undefined
  );
  readonly clinicDoctors = computed(() =>
    this.clinicId() ? this.clinicService.getDoctorsByClinic(this.clinicId()) : []
  );

  readonly filteredAppointments = computed(() => {
    const q = this.search().trim().toLowerCase();
    const docId = this.doctorFilter();
    const status = this.statusFilter();

    return this.apptService.getByClinic(this.clinicId()).filter((a) => {
      if (docId && a.doctorId !== docId) return false;
      if (status && a.status !== status) return false;
      if (!q) return true;
      return (
        a.patientName.toLowerCase().includes(q) ||
        a.bookingCode.toLowerCase().includes(q) ||
        a.patientPhone.includes(q)
      );
    });
  });

  readonly walkinSlots = computed(() => {
    if (!this.walkinDoctorId() || !this.walkinDate()) return [];
    return this.clinicService.getAvailableSlots(this.walkinDoctorId(), this.walkinDate());
  });

  openWalkinModal(): void {
    const firstDoc = this.clinicDoctors()[0];
    this.walkinDoctorId.set(firstDoc?.id || '');
    this.walkinTime.set('');
    this.walkin = { patientName: '', patientPhone: '', visitType: 'consultation', paymentMethod: 'clinic_cash' };
    this.showWalkin.set(true);
  }

  async submitWalkin(): Promise<void> {
    await this.apptService.createBooking({
      patientId: `walkin_${Date.now()}`,
      patientName: this.walkin.patientName,
      patientPhone: this.walkin.patientPhone || '01000000000',
      clinicId: this.clinicId(),
      doctorId: this.walkinDoctorId(),
      date: this.walkinDate(),
      time: this.walkinTime(),
      visitType: this.walkin.visitType,
      reasonForVisit: 'حجز عن طريق الاستقبال',
      paymentMethod: this.walkin.paymentMethod,
      bookingSource: 'receptionist_walkin'
    });
    this.showWalkin.set(false);
    this.toast.success(this.i18n.t('book.bookingSuccess'));
  }

  async checkIn(appt: Appointment): Promise<void> {
    await this.apptService.updateStatus(appt.id, 'checked_in');
    this.toast.success(this.i18n.t('status.checked_in'));
  }

  async collectCash(appt: Appointment): Promise<void> {
    await this.apptService.markPaymentStatus(appt.id, 'paid');
    this.toast.success(this.i18n.t('payStatus.paid'));
  }

  async cancelByReception(appt: Appointment): Promise<void> {
    await this.apptService.cancelAppointment({
      appointmentId: appt.id,
      reason: 'Cancelled by reception desk',
      cancelledBy: 'receptionist'
    });
    this.toast.info(this.i18n.t('status.cancelled'));
  }
}
