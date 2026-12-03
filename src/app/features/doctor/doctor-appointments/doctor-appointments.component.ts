import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Appointment, MedicalAttachment, Prescription } from '../../../core/models';
import {
  AppointmentService,
  AttachmentService,
  AuthService,
  I18nService,
  PrescriptionService,
  ToastService
} from '../../../core/services';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { AttachmentModalComponent } from '../../../shared/components/attachment-modal/attachment-modal.component';
import { PrescriptionModalComponent } from '../../../shared/components/prescription-modal/prescription-modal.component';
import { PrescriptionComposerComponent } from '../prescription-composer/prescription-composer.component';

@Component({
  selector: 'app-doctor-appointments',
  standalone: true,
  imports: [
    FormsModule,
    StatusBadgeComponent,
    AttachmentModalComponent,
    PrescriptionModalComponent,
    PrescriptionComposerComponent
  ],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <!-- Stats Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <span class="text-xs font-bold text-slate-500">{{ i18n.t('doc.statsToday') }}</span>
          <p class="mt-2 text-2xl font-extrabold text-slate-900">{{ todayCount() }}</p>
        </div>
        <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <span class="text-xs font-bold text-slate-500">{{ i18n.t('doc.statsUpcoming') }}</span>
          <p class="mt-2 text-2xl font-extrabold text-teal-600">{{ upcomingList().length }}</p>
        </div>
        <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <span class="text-xs font-bold text-slate-500">{{ i18n.t('doc.statsCompleted') }}</span>
          <p class="mt-2 text-2xl font-extrabold text-emerald-600">{{ completedCount() }}</p>
        </div>
        <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <span class="text-xs font-bold text-slate-500">{{ i18n.t('doc.statsRx') }}</span>
          <p class="mt-2 text-2xl font-extrabold text-sky-600">{{ rxCount() }}</p>
        </div>
      </div>

      <!-- Filter & Tabs -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="inline-flex rounded-2xl bg-slate-200/70 p-1 self-start">
          <button
            type="button"
            (click)="tab.set('upcoming')"
            class="rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
            [class.bg-white]="tab() === 'upcoming'"
            [class.text-teal-700]="tab() === 'upcoming'"
            [class.shadow-xs]="tab() === 'upcoming'"
          >
            {{ i18n.t('appt.upcoming') }} ({{ upcomingList().length }})
          </button>
          <button
            type="button"
            (click)="tab.set('past')"
            class="rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
            [class.bg-white]="tab() === 'past'"
            [class.text-teal-700]="tab() === 'past'"
            [class.shadow-xs]="tab() === 'past'"
          >
            {{ i18n.t('appt.past') }} ({{ pastList().length }})
          </button>
        </div>

        <input
          type="text"
          [ngModel]="search()"
          (ngModelChange)="search.set($event)"
          [placeholder]="i18n.t('common.search')"
          class="w-full sm:w-72 rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-teal-500"
        />
      </div>

      <!-- Appointments List -->
      @if (filteredList().length === 0) {
        <div class="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          {{ i18n.t('common.noData') }}
        </div>
      } @else {
        <div class="space-y-4">
          @for (appt of filteredList(); track appt.id) {
            <div class="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <div class="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div class="space-y-1.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-extrabold text-slate-700">
                      #{{ appt.bookingCode }}
                    </span>
                    <app-status-badge
                      [appointmentStatus]="appt.status"
                      [paymentStatus]="appt.paymentStatus"
                    />
                  </div>
                  <h3 class="text-lg font-extrabold text-slate-900">{{ appt.patientName }}</h3>
                  <p class="text-xs text-slate-500">
                    📞 {{ appt.patientPhone }} • {{ appt.reasonForVisit }}
                  </p>
                </div>

                <div class="rounded-2xl bg-slate-50 px-4 py-3 border border-slate-200/80 text-xs space-y-1">
                  <div class="font-extrabold text-slate-900">📅 {{ appt.date }} • 🕒 {{ appt.time }}</div>
                  <div class="font-bold text-teal-700">{{ appt.fee }} {{ i18n.t('common.currency') }}</div>
                </div>
              </div>

              <!-- Patient Uploaded Scans/Labs -->
              @let atts = getAttachments(appt.id);
              @if (atts.length) {
                <div class="rounded-2xl bg-sky-50/70 border border-sky-100 p-3.5">
                  <p class="text-xs font-extrabold text-sky-900 mb-2">
                    {{ i18n.t('appt.attachedFiles') }} ({{ atts.length }})
                  </p>
                  <div class="flex flex-wrap gap-2">
                    @for (att of atts; track att.id) {
                      <button
                        type="button"
                        (click)="previewAttachment.set(att)"
                        class="rounded-xl bg-white border border-sky-200 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 cursor-pointer"
                      >
                        🔬 {{ att.title }}
                      </button>
                    }
                  </div>
                </div>
              }

              <!-- Actions Bar -->
              <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div class="flex flex-wrap gap-2">
                  @if (appt.status === 'confirmed' || appt.status === 'checked_in') {
                    <button
                      type="button"
                      (click)="setStatus(appt.id, 'in_progress')"
                      class="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-amber-600 cursor-pointer"
                    >
                      {{ i18n.t('doc.startVisit') }}
                    </button>
                  }
                  @if (appt.status === 'in_progress' || appt.status === 'checked_in' || appt.status === 'confirmed') {
                    <button
                      type="button"
                      (click)="setStatus(appt.id, 'completed')"
                      class="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      {{ i18n.t('doc.completeVisit') }}
                    </button>
                  }
                  @if (appt.paymentStatus === 'pending' && appt.status !== 'cancelled') {
                    <button
                      type="button"
                      (click)="markCashPaid(appt.id)"
                      class="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                    >
                      💵 {{ i18n.t('rec.collectCash') }}
                    </button>
                  }
                </div>

                <div class="flex flex-wrap gap-2">
                  @if (getPrescription(appt.id); as rx) {
                    <button
                      type="button"
                      (click)="previewPrescription.set(rx)"
                      class="rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-extrabold text-teal-800 hover:bg-teal-100 cursor-pointer"
                    >
                      👁️ {{ i18n.t('appt.viewRx') }}
                    </button>
                  }
                  @if (appt.status !== 'cancelled') {
                    <button
                      type="button"
                      (click)="composerTarget.set(appt)"
                      class="rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-teal-700 cursor-pointer"
                    >
                      💊 {{ appt.prescriptionId ? i18n.t('doc.editRx') : i18n.t('doc.sendRx') }}
                    </button>
                  }
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>

    @if (composerTarget(); as target) {
      <app-prescription-composer
        [appointment]="target"
        (closed)="composerTarget.set(null)"
        (saved)="composerTarget.set(null)"
      />
    }

    <app-prescription-modal
      [prescription]="previewPrescription()"
      (closed)="previewPrescription.set(null)"
    />
    <app-attachment-modal
      [attachment]="previewAttachment()"
      (closed)="previewAttachment.set(null)"
    />
  `
})
export class DoctorAppointmentsComponent {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly prescriptionService = inject(PrescriptionService);
  private readonly toast = inject(ToastService);

  readonly tab = signal<'upcoming' | 'past'>('upcoming');
  readonly search = signal('');
  readonly composerTarget = signal<Appointment | null>(null);
  readonly previewPrescription = signal<Prescription | null>(null);
  readonly previewAttachment = signal<MedicalAttachment | null>(null);

  private readonly todayYmd = new Date().toISOString().slice(0, 10);

  readonly doctorAppointments = computed(() => {
    const docId = this.auth.currentUser()?.doctorId;
    return docId ? this.appointmentService.getByDoctor(docId) : [];
  });

  readonly upcomingList = computed(() =>
    this.doctorAppointments().filter((a) => this.appointmentService.isUpcoming(a))
  );

  readonly pastList = computed(() =>
    this.doctorAppointments().filter((a) => !this.appointmentService.isUpcoming(a))
  );

  readonly todayCount = computed(
    () => this.doctorAppointments().filter((a) => a.date === this.todayYmd && a.status !== 'cancelled').length
  );

  readonly completedCount = computed(
    () => this.doctorAppointments().filter((a) => a.status === 'completed').length
  );

  readonly rxCount = computed(() => {
    const docId = this.auth.currentUser()?.doctorId;
    return docId ? this.prescriptionService.getByDoctor(docId).length : 0;
  });

  readonly filteredList = computed(() => {
    const list = this.tab() === 'upcoming' ? this.upcomingList() : this.pastList();
    const q = this.search().trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (a) =>
        a.patientName.toLowerCase().includes(q) ||
        a.bookingCode.toLowerCase().includes(q) ||
        a.patientPhone.includes(q)
    );
  });

  getAttachments(apptId: string): MedicalAttachment[] {
    return this.attachmentService.getByAppointment(apptId);
  }

  getPrescription(apptId: string): Prescription | undefined {
    return this.prescriptionService.getByAppointment(apptId);
  }

  async setStatus(id: string, status: 'in_progress' | 'completed'): Promise<void> {
    await this.appointmentService.updateStatus(id, status);
    this.toast.success(this.i18n.t('status.' + status));
  }

  async markCashPaid(id: string): Promise<void> {
    await this.appointmentService.markPaymentStatus(id, 'paid');
    this.toast.success(this.i18n.t('payStatus.paid'));
  }
}
