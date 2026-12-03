import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Appointment,
  AttachmentCategory,
  MedicalAttachment,
  Prescription
} from '../../../core/models';
import {
  AppointmentService,
  AttachmentService,
  AuthService,
  ClinicService,
  I18nService,
  PrescriptionService,
  ToastService
} from '../../../core/services';
import { readFileAsDataUrl } from '../../../core/utils/file-reader.util';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { PrescriptionModalComponent } from '../../../shared/components/prescription-modal/prescription-modal.component';
import { AttachmentModalComponent } from '../../../shared/components/attachment-modal/attachment-modal.component';

@Component({
  selector: 'app-patient-appointments',
  standalone: true,
  imports: [
    FormsModule,
    StatusBadgeComponent,
    PrescriptionModalComponent,
    AttachmentModalComponent
  ],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('nav.myAppointments') }}</h1>
          <p class="text-xs text-slate-500 mt-1">
            {{ i18n.lang() === 'ar'
              ? 'يمكنك تعديل أو إلغاء الحجز قبل الموعد بالمدة المحددة من العيادة (الافتراضي ساعتين)'
              : 'You can cancel or reschedule before the clinic minimum notice window (default 2 hours)' }}
          </p>
        </div>

        <div class="inline-flex rounded-2xl bg-slate-200/70 p-1 self-start">
          <button
            type="button"
            (click)="activeTab.set('upcoming')"
            class="rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
            [class.bg-white]="activeTab() === 'upcoming'"
            [class.text-teal-700]="activeTab() === 'upcoming'"
            [class.shadow-xs]="activeTab() === 'upcoming'"
          >
            {{ i18n.t('appt.upcoming') }} ({{ upcomingList().length }})
          </button>
          <button
            type="button"
            (click)="activeTab.set('past')"
            class="rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
            [class.bg-white]="activeTab() === 'past'"
            [class.text-teal-700]="activeTab() === 'past'"
            [class.shadow-xs]="activeTab() === 'past'"
          >
            {{ i18n.t('appt.past') }} ({{ pastList().length }})
          </button>
        </div>
      </div>

      @if (displayedList().length === 0) {
        <div class="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm font-semibold text-slate-500">
          {{ i18n.t('common.noData') }}
        </div>
      } @else {
        <div class="space-y-4">
          @for (appt of displayedList(); track appt.id) {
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
                    @if (appt.queueNumber) {
                      <span class="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                        {{ i18n.lang() === 'ar' ? 'دور رقم' : 'Queue' }} #{{ appt.queueNumber }}
                      </span>
                    }
                  </div>
                  <h3 class="text-lg font-extrabold text-slate-900">
                    {{ i18n.pick(appt.doctorName) }}
                  </h3>
                  <p class="text-xs font-semibold text-teal-700">
                    {{ i18n.pick(appt.clinicName) }} • {{ i18n.pick(appt.specialtyName) }}
                  </p>
                  <p class="text-xs text-slate-500">{{ appt.reasonForVisit }}</p>
                </div>

                <div class="flex flex-col sm:items-end gap-1 rounded-2xl bg-slate-50 px-4 py-3 border border-slate-200/70">
                  <span class="text-sm font-extrabold text-slate-900">
                    📅 {{ appt.date }} • 🕒 {{ appt.time }}
                  </span>
                  <span class="text-xs font-bold text-slate-600">
                    {{ appt.fee }} {{ i18n.t('common.currency') }} ({{ payMethodLabel(appt.paymentMethod) }})
                  </span>
                </div>
              </div>

              <!-- Policy Alert for Upcoming -->
              @if (activeTab() === 'upcoming') {
                @let policy = getCancelCheck(appt.id);
                <div
                  class="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs border"
                  [class.bg-emerald-50/70]="policy.allowed"
                  [class.border-emerald-200]="policy.allowed"
                  [class.text-emerald-900]="policy.allowed"
                  [class.bg-amber-50]="!policy.allowed"
                  [class.border-amber-200]="!policy.allowed"
                  [class.text-amber-900]="!policy.allowed"
                >
                  <div>
                    @if (policy.allowed) {
                      <span class="font-bold">
                        ✓ {{ i18n.lang() === 'ar'
                          ? 'متاح التعديل والإلغاء (متبقي ' + policy.hoursRemaining + ' ساعة — الحد الأدنى ' + policy.requiredHours + ' ساعات)'
                          : 'Cancel/Reschedule allowed (' + policy.hoursRemaining + 'h left, min ' + policy.requiredHours + 'h required)' }}
                      </span>
                    } @else {
                      <span class="font-bold">
                        🔒 {{ i18n.t('appt.policyLocked') }} ({{ policy.hoursRemaining }}h / {{ policy.requiredHours }}h)
                      </span>
                    }
                  </div>

                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      (click)="openUploadModal(appt)"
                      class="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      + {{ i18n.t('appt.uploadScan') }}
                    </button>
                    <button
                      type="button"
                      [disabled]="!getRescheduleCheck(appt.id).allowed"
                      (click)="openRescheduleModal(appt)"
                      class="rounded-xl bg-sky-600 px-3 py-1.5 font-bold text-white hover:bg-sky-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {{ i18n.t('appt.reschedule') }}
                    </button>
                    <button
                      type="button"
                      [disabled]="!policy.allowed"
                      (click)="openCancelModal(appt)"
                      class="rounded-xl bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {{ i18n.t('appt.cancelBooking') }}
                    </button>
                  </div>
                </div>
              }

              <!-- Attached Files & Prescription Row -->
              <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div class="flex flex-wrap items-center gap-2">
                  @for (att of getAttachments(appt.id); track att.id) {
                    <button
                      type="button"
                      (click)="previewAttachment.set(att)"
                      class="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-sky-50 hover:text-sky-700 cursor-pointer"
                    >
                      📎 {{ att.title }}
                    </button>
                  }
                </div>

                @if (getPrescription(appt.id); as rx) {
                  <button
                    type="button"
                    (click)="previewPrescription.set(rx)"
                    class="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-teal-700 cursor-pointer"
                  >
                    📄 {{ i18n.t('appt.viewRx') }} ({{ rx.format.toUpperCase() }})
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>

    <!-- Cancel Modal -->
    @if (cancelTarget()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
          <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.t('appt.cancelBooking') }}</h3>
          <textarea
            [(ngModel)]="cancelReason"
            rows="3"
            [placeholder]="i18n.t('appt.cancelReason')"
            class="w-full rounded-2xl border border-slate-300 p-3 text-sm outline-none focus:border-rose-500"
          ></textarea>
          <div class="flex justify-end gap-2">
            <button
              type="button"
              (click)="cancelTarget.set(null)"
              class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
            >
              {{ i18n.t('common.back') }}
            </button>
            <button
              type="button"
              (click)="confirmCancel()"
              class="rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-700 cursor-pointer"
            >
              {{ i18n.t('common.confirm') }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Reschedule Modal -->
    @if (rescheduleTarget(); as target) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4">
          <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.t('appt.reschedule') }}</h3>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">{{ i18n.t('book.selectDate') }}</label>
            <input
              type="date"
              [ngModel]="newDate()"
              (ngModelChange)="onRescheduleDateChange($event)"
              [min]="todayYmd"
              class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div class="grid grid-cols-4 gap-2 max-h-52 overflow-y-auto">
            @for (slot of rescheduleSlots(); track slot.time) {
              <button
                type="button"
                [disabled]="!slot.isAvailable"
                (click)="newTime.set(slot.time)"
                class="rounded-xl border py-2 text-xs font-bold cursor-pointer disabled:opacity-40"
                [class.bg-teal-600]="newTime() === slot.time"
                [class.text-white]="newTime() === slot.time"
                [class.border-teal-600]="newTime() === slot.time"
              >
                {{ slot.time }}
              </button>
            }
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button
              type="button"
              (click)="rescheduleTarget.set(null)"
              class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
            >
              {{ i18n.t('common.cancel') }}
            </button>
            <button
              type="button"
              [disabled]="!newTime()"
              (click)="confirmReschedule()"
              class="rounded-xl bg-teal-600 px-5 py-2 text-xs font-extrabold text-white disabled:opacity-40 cursor-pointer"
            >
              {{ i18n.t('common.confirm') }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Upload Attachment Modal -->
    @if (uploadTarget(); as appt) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
          <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.t('appt.uploadScan') }}</h3>
          <select
            [(ngModel)]="uploadCategory"
            class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
          >
            <option value="xray">{{ i18n.t('att.xray') }}</option>
            <option value="lab">{{ i18n.t('att.lab') }}</option>
            <option value="report">{{ i18n.t('att.report') }}</option>
          </select>
          <input
            type="text"
            [(ngModel)]="uploadTitle"
            [placeholder]="i18n.t('att.titlePlaceholder')"
            class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="file"
            accept="image/*,application/pdf"
            (change)="onUploadFileChange($event, appt)"
            class="w-full text-xs file:rounded-xl file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:font-bold file:text-teal-700 cursor-pointer"
          />
          <div class="flex justify-end">
            <button
              type="button"
              (click)="uploadTarget.set(null)"
              class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
            >
              {{ i18n.t('common.close') }}
            </button>
          </div>
        </div>
      </div>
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
export class PatientAppointmentsComponent {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly clinicService = inject(ClinicService);
  private readonly prescriptionService = inject(PrescriptionService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly toast = inject(ToastService);

  readonly activeTab = signal<'upcoming' | 'past'>('upcoming');
  readonly cancelTarget = signal<Appointment | null>(null);
  readonly rescheduleTarget = signal<Appointment | null>(null);
  readonly uploadTarget = signal<Appointment | null>(null);
  readonly previewPrescription = signal<Prescription | null>(null);
  readonly previewAttachment = signal<MedicalAttachment | null>(null);

  cancelReason = '';
  uploadCategory: AttachmentCategory = 'xray';
  uploadTitle = '';

  readonly todayYmd = new Date().toISOString().slice(0, 10);
  readonly newDate = signal<string>(this.todayYmd);
  readonly newTime = signal<string>('');

  readonly myAppointments = computed(() => {
    const user = this.auth.currentUser();
    if (!user) return [];
    return this.appointmentService.getByPatient(user.id);
  });

  readonly upcomingList = computed(() =>
    this.myAppointments().filter((a) => this.appointmentService.isUpcoming(a))
  );

  readonly pastList = computed(() =>
    this.myAppointments().filter((a) => !this.appointmentService.isUpcoming(a))
  );

  readonly displayedList = computed(() =>
    this.activeTab() === 'upcoming' ? this.upcomingList() : this.pastList()
  );

  readonly rescheduleSlots = computed(() => {
    const target = this.rescheduleTarget();
    if (!target) return [];
    return this.clinicService.getAvailableSlots(target.doctorId, this.newDate());
  });

  getCancelCheck(id: string) {
    return this.appointmentService.checkCancellationPolicy(id);
  }

  getRescheduleCheck(id: string) {
    return this.appointmentService.checkReschedulePolicy(id);
  }

  getAttachments(apptId: string): MedicalAttachment[] {
    return this.attachmentService.getByAppointment(apptId);
  }

  getPrescription(apptId: string): Prescription | undefined {
    return this.prescriptionService.getByAppointment(apptId);
  }

  payMethodLabel(method: string): string {
    if (method === 'online_card') return this.i18n.lang() === 'ar' ? 'بطاقة بنكية' : 'Card';
    if (method === 'online_wallet') return this.i18n.lang() === 'ar' ? 'محفظة إلكترونية' : 'Wallet';
    return this.i18n.lang() === 'ar' ? 'نقداً بالعيادة' : 'Clinic Cash';
  }

  openCancelModal(appt: Appointment): void {
    this.cancelReason = '';
    this.cancelTarget.set(appt);
  }

  async confirmCancel(): Promise<void> {
    const target = this.cancelTarget();
    if (!target) return;
    try {
      await this.appointmentService.cancelAppointment({
        appointmentId: target.id,
        reason: this.cancelReason || 'Cancelled by patient',
        cancelledBy: 'patient'
      });
      this.toast.success(this.i18n.lang() === 'ar' ? 'تم إلغاء الحجز بنجاح' : 'Booking cancelled');
      this.cancelTarget.set(null);
    } catch {
      this.toast.error(this.i18n.t('appt.policyLocked'));
    }
  }

  openRescheduleModal(appt: Appointment): void {
    this.rescheduleTarget.set(appt);
    this.newDate.set(appt.date);
    this.newTime.set('');
  }

  onRescheduleDateChange(date: string): void {
    this.newDate.set(date);
    this.newTime.set('');
  }

  async confirmReschedule(): Promise<void> {
    const target = this.rescheduleTarget();
    if (!target || !this.newTime()) return;
    try {
      await this.appointmentService.rescheduleAppointment({
        appointmentId: target.id,
        newDate: this.newDate(),
        newTime: this.newTime(),
        requestedBy: 'patient'
      });
      this.toast.success(this.i18n.lang() === 'ar' ? 'تم تعديل الموعد بنجاح' : 'Appointment rescheduled');
      this.rescheduleTarget.set(null);
    } catch {
      this.toast.error(this.i18n.t('appt.policyLocked'));
    }
  }

  openUploadModal(appt: Appointment): void {
    this.uploadTitle = '';
    this.uploadTarget.set(appt);
  }

  async onUploadFileChange(event: Event, appt: Appointment): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    await this.attachmentService.uploadAttachment({
      patientId: appt.patientId,
      appointmentId: appt.id,
      doctorId: appt.doctorId,
      category: this.uploadCategory,
      title: this.uploadTitle.trim() || file.name,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSizeBytes: file.size,
      dataUrl
    });
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم رفع الملف وإرساله للطبيب' : 'File uploaded for doctor');
    this.uploadTarget.set(null);
  }
}
