import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReceptionistPermission } from '../../../core/models';
import {
  AppointmentService,
  AuthService,
  ClinicService,
  I18nService,
  ToastService
} from '../../../core/services';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-receptionist-desk',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <!-- Header + Active Permissions Strip -->
      <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('nav.receptionDesk') }}</h1>
            @if (clinic(); as c) {
              <p class="text-xs font-bold text-teal-700 mt-1">{{ i18n.pick(c.name) }}</p>
            }
          </div>

          @if (can('create_walkin_booking')) {
            <button
              type="button"
              (click)="showWalkinModal.set(true)"
              class="rounded-2xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-teal-700 cursor-pointer self-start"
            >
              + {{ i18n.t('rec.walkinBtn') }}
            </button>
          }
        </div>

        <!-- Permissions Badges -->
        <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span class="text-[11px] font-bold text-slate-500 me-1">
            {{ i18n.lang() === 'ar' ? 'صلاحياتك الحالية:' : 'Active Permissions:' }}
          </span>
          @for (perm of allPermissions; track perm) {
            <span
              class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              [class.bg-emerald-50]="can(perm)"
              [class.text-emerald-700]="can(perm)"
              [class.bg-slate-100]="!can(perm)"
              [class.text-slate-400]="!can(perm)"
              [class.line-through]="!can(perm)"
            >
              {{ i18n.t('perm.' + perm) }}
            </span>
          }
        </div>
      </div>

      @if (!can('view_appointments')) {
        <div class="rounded-3xl border border-amber-200 bg-amber-50 p-10 text-center text-sm font-bold text-amber-900">
          🔒 {{ i18n.t('rec.noPermission') }}
        </div>
      } @else {
        <!-- Filters -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
          <input
            type="text"
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
            [placeholder]="i18n.t('common.search')"
            class="rounded-2xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-teal-500"
          />
          <select
            [ngModel]="doctorFilter()"
            (ngModelChange)="doctorFilter.set($event)"
            class="rounded-2xl border border-slate-200 px-4 py-2 text-sm outline-none"
          >
            <option value="all">{{ i18n.t('common.all') }} ({{ i18n.lang() === 'ar' ? 'الأطباء' : 'Doctors' }})</option>
            @for (doc of clinicDoctors(); track doc.id) {
              <option [value]="doc.id">{{ i18n.pick(doc.name) }}</option>
            }
          </select>
          <select
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event)"
            class="rounded-2xl border border-slate-200 px-4 py-2 text-sm outline-none"
          >
            <option value="all">{{ i18n.t('common.all') }}</option>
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
            <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-extrabold text-slate-700">
                    #{{ appt.bookingCode }}
                  </span>
                  @if (can('manage_queue') && appt.queueNumber) {
                    <span class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700">
                      {{ i18n.lang() === 'ar' ? 'دور' : 'Q' }} #{{ appt.queueNumber }}
                    </span>
                  }
                  <app-status-badge
                    [appointmentStatus]="appt.status"
                    [paymentStatus]="appt.paymentStatus"
                  />
                </div>
                <h3 class="text-base font-extrabold text-slate-900">{{ appt.patientName }}</h3>
                <p class="text-xs text-slate-500">
                  🩺 {{ i18n.pick(appt.doctorName) }} • 📅 {{ appt.date }} {{ appt.time }} •
                  📞 {{ can('view_patient_contact') ? appt.patientPhone : '•••••••••••' }}
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                @if (can('checkin_patient') && appt.status === 'confirmed') {
                  <button
                    type="button"
                    (click)="checkIn(appt.id)"
                    class="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    ✓ {{ i18n.t('rec.checkIn') }}
                  </button>
                }

                @if (can('collect_payment') && appt.paymentStatus === 'pending' && appt.status !== 'cancelled') {
                  <button
                    type="button"
                    (click)="collectCash(appt.id)"
                    class="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    💵 {{ i18n.t('rec.collectCash') }} ({{ appt.fee }})
                  </button>
                }

                @if (can('cancel_reschedule') && appt.status !== 'cancelled' && appt.status !== 'completed') {
                  <button
                    type="button"
                    (click)="cancelByReception(appt.id)"
                    class="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    {{ i18n.t('common.cancel') }}
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>

    <!-- Walk-in Booking Modal -->
    @if (showWalkinModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.t('rec.walkinBtn') }}</h3>
            <button type="button" (click)="showWalkinModal.set(false)" class="text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
          </div>

          <form (ngSubmit)="submitWalkin()" class="space-y-3">
            <input
              type="text"
              name="wName"
              [(ngModel)]="walkin.patientName"
              required
              [placeholder]="i18n.lang() === 'ar' ? 'اسم المريض' : 'Patient Name'"
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <input
              type="tel"
              name="wPhone"
              [(ngModel)]="walkin.patientPhone"
              required
              [placeholder]="i18n.t('auth.phone')"
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <select
              name="wDoc"
              [(ngModel)]="walkin.doctorId"
              (ngModelChange)="refreshWalkinSlots()"
              required
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            >
              @for (doc of clinicDoctors(); track doc.id) {
                <option [value]="doc.id">{{ i18n.pick(doc.name) }}</option>
              }
            </select>
            <div class="grid grid-cols-2 gap-3">
              <input
                type="date"
                name="wDate"
                [(ngModel)]="walkin.date"
                (ngModelChange)="refreshWalkinSlots()"
                required
                class="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                name="wTime"
                [(ngModel)]="walkin.time"
                required
                class="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                @for (slot of walkinSlots(); track slot.time) {
                  @if (slot.isAvailable) {
                    <option [value]="slot.time">{{ slot.time }}</option>
                  }
                }
              </select>
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" (click)="showWalkinModal.set(false)" class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold cursor-pointer">
                {{ i18n.t('common.cancel') }}
              </button>
              <button type="submit" class="rounded-xl bg-teal-600 px-5 py-2 text-xs font-extrabold text-white cursor-pointer">
                {{ i18n.t('common.confirm') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `
})
export class ReceptionistDeskComponent {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly clinicService = inject(ClinicService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly toast = inject(ToastService);

  readonly allPermissions: ReceptionistPermission[] = [
    'view_appointments',
    'create_walkin_booking',
    'checkin_patient',
    'cancel_reschedule',
    'collect_payment',
    'view_patient_contact',
    'manage_queue'
  ];

  readonly search = signal('');
  readonly doctorFilter = signal('all');
  readonly statusFilter = signal('all');
  readonly showWalkinModal = signal(false);

  walkin = {
    patientName: '',
    patientPhone: '',
    doctorId: '',
    date: new Date().toISOString().slice(0, 10),
    time: ''
  };

  readonly clinic = computed(() => {
    const cid = this.auth.currentUser()?.clinicId;
    return cid ? this.clinicService.getClinicById(cid) : undefined;
  });

  readonly clinicDoctors = computed(() => {
    const c = this.clinic();
    const docs = c ? this.clinicService.getDoctorsByClinic(c.id) : [];
    if (docs.length && !this.walkin.doctorId) {
      this.walkin.doctorId = docs[0].id;
    }
    return docs;
  });

  readonly walkinSlots = computed(() => {
    const docId = this.walkin.doctorId || this.clinicDoctors()[0]?.id;
    if (!docId) return [];
    return this.clinicService.getAvailableSlots(docId, this.walkin.date);
  });

  readonly filteredAppointments = computed(() => {
    const c = this.clinic();
    if (!c) return [];
    const q = this.search().trim().toLowerCase();
    return this.appointmentService.getByClinic(c.id).filter((a) => {
      const matchDoc = this.doctorFilter() === 'all' || a.doctorId === this.doctorFilter();
      const matchStatus = this.statusFilter() === 'all' || a.status === this.statusFilter();
      const matchSearch =
        !q ||
        a.patientName.toLowerCase().includes(q) ||
        a.bookingCode.toLowerCase().includes(q);
      return matchDoc && matchStatus && matchSearch;
    });
  });

  can(perm: ReceptionistPermission): boolean {
    return this.auth.hasPermission(perm);
  }

  refreshWalkinSlots(): void {
    const firstAvail = this.walkinSlots().find((s) => s.isAvailable);
    this.walkin.time = firstAvail?.time ?? '';
  }

  async checkIn(id: string): Promise<void> {
    await this.appointmentService.updateStatus(id, 'checked_in');
    this.toast.success(this.i18n.t('status.checked_in'));
  }

  async collectCash(id: string): Promise<void> {
    await this.appointmentService.markPaymentStatus(id, 'paid');
    this.toast.success(this.i18n.t('payStatus.paid'));
  }

  async cancelByReception(id: string): Promise<void> {
    await this.appointmentService.cancelAppointment({
      appointmentId: id,
      reason: 'Cancelled by reception desk',
      cancelledBy: 'receptionist'
    });
    this.toast.success(this.i18n.t('status.cancelled'));
  }

  async submitWalkin(): Promise<void> {
    const c = this.clinic();
    const docId = this.walkin.doctorId || this.clinicDoctors()[0]?.id;
    if (!c || !docId || !this.walkin.time) return;
    await this.appointmentService.createBooking({
      patientId: `u_walkin_${Date.now()}`,
      patientName: this.walkin.patientName,
      patientPhone: this.walkin.patientPhone,
      clinicId: c.id,
      doctorId: docId,
      date: this.walkin.date,
      time: this.walkin.time,
      reasonForVisit: 'حجز حضوري من الاستقبال',
      paymentMethod: 'clinic_cash',
      bookingSource: 'receptionist_walkin'
    });
    this.showWalkinModal.set(false);
    this.walkin.patientName = '';
    this.walkin.patientPhone = '';
    this.toast.success(this.i18n.t('book.bookingSuccess'));
  }
}
