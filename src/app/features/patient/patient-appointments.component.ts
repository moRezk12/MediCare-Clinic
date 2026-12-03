import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Appointment,
  AttachmentCategory,
  MedicalAttachment,
  Prescription
} from '../../core/models';
import {
  AppointmentService,
  AttachmentService,
  AuthService,
  ClinicService,
  I18nService,
  PrescriptionService,
  ReviewService,
  ToastService
} from '../../core/services';
import { readFileAsDataUrl } from '../../core/utils/file-reader.util';
import { AttachmentModalComponent } from '../../shared/components/attachment-modal/attachment-modal.component';
import { PrescriptionModalComponent } from '../../shared/components/prescription-modal/prescription-modal.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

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
    <div class="mx-auto max-w-6xl px-4 py-7 sm:px-6 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('nav.myAppointments') }}</h1>
          <p class="text-xs text-slate-500 mt-1">
            {{ i18n.t('appt.policyNote') }}:
            {{ i18n.lang() === 'ar' ? 'يمكنك الإلغاء أو تعديل الموعد قبل الموعد بـ ساعتين (أو حسب سياسة الطبيب)' : 'Cancel or reschedule up to 2 hours (or doctor policy) before appointment' }}
          </p>
        </div>

        <div class="inline-flex rounded-2xl bg-slate-200/70 p-1">
          <button
            type="button"
            (click)="activeTab.set('upcoming')"
            class="rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
            [class]="activeTab() === 'upcoming' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'"
          >
            {{ i18n.t('appt.upcoming') }} ({{ upcomingList().length }})
          </button>
          <button
            type="button"
            (click)="activeTab.set('past')"
            class="rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
            [class]="activeTab() === 'past' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'"
          >
            {{ i18n.t('appt.past') }} ({{ pastList().length }})
          </button>
        </div>
      </div>

      <div class="space-y-4">
        @for (appt of displayedList(); track appt.id) {
          @let cancelPolicy = apptService.checkCancellationPolicy(appt.id);
          @let reschedPolicy = apptService.checkReschedulePolicy(appt.id);
          @let rx = getRx(appt.id);
          @let files = getAttachments(appt.id);
          @let rev = getReview(appt.id);

          <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-700">
                    #{{ appt.bookingCode }}
                  </span>
                  <span
                    class="rounded-lg px-2 py-0.5 text-[11px] font-bold"
                    [class]="appt.visitType === 'follow_up' ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'"
                  >
                    {{ appt.visitType === 'follow_up' ? i18n.t('visit.followUp') : i18n.t('visit.consultation') }}
                  </span>
                  <app-status-badge
                    [appointmentStatus]="appt.status"
                    [paymentStatus]="appt.paymentStatus"
                  />
                  @if (rev) {
                    <span class="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 border border-amber-200">
                      ★ {{ rev.rating }}/5
                    </span>
                  }
                </div>
                <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.pick(appt.doctorName) }}</h3>
                <p class="text-xs text-slate-500">
                  {{ i18n.pick(appt.clinicName) }} • {{ i18n.pick(appt.specialtyName) }}
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 border border-slate-200/70">
                <div>
                  <p class="text-[11px] text-slate-500">{{ i18n.t('book.selectDate') }}</p>
                  <p class="text-sm font-extrabold text-slate-900">{{ appt.date }} • {{ appt.time }}</p>
                </div>
                <div class="h-8 w-px bg-slate-200"></div>
                <div>
                  <p class="text-[11px] text-slate-500">{{ i18n.t('auth.fee') }}</p>
                  <p class="text-sm font-extrabold text-teal-700">
                    {{ appt.fee === 0 ? i18n.t('visit.free') : appt.fee + ' ' + i18n.t('common.currency') }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Policy warning if within lock window -->
            @if (activeTab() === 'upcoming' && !cancelPolicy.allowed) {
              <div class="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-semibold text-amber-900 flex items-center justify-between gap-2">
                <span>
                  🔒 {{ i18n.t('appt.policyLocked') }} ({{ cancelPolicy.requiredHours }} {{ i18n.t('common.hours') }})
                </span>
                <span class="font-extrabold">
                  {{ cancelPolicy.hoursRemaining }}h {{ i18n.lang() === 'ar' ? 'متبقي' : 'left' }}
                </span>
              </div>
            }

            <!-- Attached Files (from Patient & Doctor) + Actions -->
            <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div class="flex flex-wrap items-center gap-2">
                @for (file of files; track file.id) {
                  <button
                    type="button"
                    (click)="previewAttachment.set(file)"
                    class="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer"
                    [class]="file.uploadedByRole === 'doctor' ? 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'"
                  >
                    {{ file.uploadedByRole === 'doctor' ? '👨‍⚕️' : '📎' }} {{ file.title }}
                  </button>
                }
              </div>

              <div class="flex flex-wrap items-center gap-2">
                @if (rx) {
                  <button
                    type="button"
                    (click)="previewRx.set(rx)"
                    class="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    📄 {{ i18n.t('appt.viewRx') }}
                  </button>
                }

                @if (appt.status === 'completed' && !rev) {
                  <button
                    type="button"
                    (click)="openReviewModal(appt)"
                    class="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-amber-600 cursor-pointer"
                  >
                    ★ {{ i18n.t('review.rateDoctor') }}
                  </button>
                }

                @if (appt.status !== 'cancelled') {
                  <button
                    type="button"
                    (click)="openUploadModal(appt)"
                    class="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    + {{ i18n.t('appt.uploadScan') }}
                  </button>
                }

                @if (activeTab() === 'upcoming') {
                  <button
                    type="button"
                    [disabled]="!reschedPolicy.allowed"
                    (click)="openReschedule(appt)"
                    class="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {{ i18n.t('appt.reschedule') }}
                  </button>

                  <button
                    type="button"
                    [disabled]="!cancelPolicy.allowed"
                    (click)="openCancel(appt)"
                    class="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {{ i18n.t('appt.cancelBooking') }}
                  </button>
                }
              </div>
            </div>
          </div>
        } @empty {
          <div class="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            {{ i18n.t('common.noData') }}
          </div>
        }
      </div>
    </div>

    <!-- Reschedule Modal (Constrained to Doctor's Available Dates & Slots ONLY) -->
    @if (rescheduleTarget(); as target) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4">
          <div>
            <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.t('appt.reschedule') }}</h3>
            <p class="text-xs text-slate-500">{{ i18n.t('book.onlyAvailableDates') }}</p>
          </div>

          @let reschedGroups = rescheduleScheduleGroups();
          <div class="space-y-3 max-h-60 overflow-y-auto">
            @if (reschedGroups.fixedDays.length === 0 && reschedGroups.variableDates.length === 0) {
              <p class="text-xs text-rose-600">{{ i18n.t('book.noSlots') }}</p>
            } @else {
              @if (reschedGroups.fixedDays.length) {
                <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                  <p class="text-[11px] font-extrabold text-slate-700">📅 {{ i18n.t('sched.fixedDays') }}</p>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    @for (opt of reschedGroups.fixedDays; track opt.date) {
                      <button
                        type="button"
                        (click)="onNewDate(opt.date)"
                        class="rounded-xl border px-2.5 py-2 text-start text-xs transition cursor-pointer"
                        [class]="newDate() === opt.date ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 bg-white text-slate-800 hover:border-teal-400'"
                      >
                        <p class="font-extrabold">{{ formatDayName(opt.date) }} ({{ opt.startTime }})</p>
                        <p class="text-[10px] opacity-90">{{ opt.date }} • {{ opt.availableCount }} {{ i18n.lang() === 'ar' ? 'متاح' : 'slots' }}</p>
                      </button>
                    }
                  </div>
                </div>
              }

              @if (reschedGroups.variableDates.length) {
                <div class="rounded-2xl border border-sky-200 bg-sky-50/50 p-3 space-y-2">
                  <p class="text-[11px] font-extrabold text-sky-900">🗓️ {{ i18n.t('sched.variableDates') }}</p>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    @for (opt of reschedGroups.variableDates; track opt.date) {
                      <button
                        type="button"
                        (click)="onNewDate(opt.date)"
                        class="rounded-xl border px-2.5 py-2 text-start text-xs transition cursor-pointer"
                        [class]="newDate() === opt.date ? 'border-sky-600 bg-sky-600 text-white' : 'border-sky-200 bg-white text-slate-800 hover:border-sky-400'"
                      >
                        <p class="font-extrabold">{{ formatDayName(opt.date) }} ({{ opt.startTime }})</p>
                        <p class="text-[10px] opacity-90">{{ opt.date }} • {{ opt.availableCount }} {{ i18n.lang() === 'ar' ? 'متاح' : 'slots' }}</p>
                      </button>
                    }
                  </div>
                </div>
              }
            }
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-2">{{ i18n.t('book.availableSlots') }}</label>
            <div class="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto">
              @for (slot of rescheduleSlots(); track slot.time) {
                <button
                  type="button"
                  [disabled]="!slot.isAvailable"
                  (click)="newTime.set(slot.time)"
                  class="rounded-xl py-2 text-xs font-bold"
                  [class]="
                    !slot.isAvailable
                      ? 'bg-slate-100 text-slate-400 line-through'
                      : newTime() === slot.time
                        ? 'bg-teal-600 text-white cursor-pointer'
                        : 'border border-slate-200 hover:border-teal-400 cursor-pointer'
                  "
                >
                  {{ slot.time }}
                </button>
              }
            </div>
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

    <!-- Cancel Modal -->
    @if (cancelTarget(); as target) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
          <h3 class="text-lg font-extrabold text-rose-700">{{ i18n.t('appt.cancelBooking') }}</h3>
          <textarea
            rows="3"
            [(ngModel)]="cancelReason"
            [placeholder]="i18n.t('appt.cancelReason')"
            class="w-full rounded-xl border border-slate-200 p-3 text-sm"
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
              class="rounded-xl bg-rose-600 px-5 py-2 text-xs font-extrabold text-white cursor-pointer"
            >
              {{ i18n.t('common.confirm') }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Multi-Upload Attachment Modal -->
    @if (uploadTarget(); as target) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
          <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.t('appt.uploadScan') }}</h3>
          <select [(ngModel)]="attCategory" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="xray">{{ i18n.t('att.xray') }}</option>
            <option value="lab">{{ i18n.t('att.lab') }}</option>
            <option value="report">{{ i18n.t('att.report') }}</option>
          </select>
          <input
            type="text"
            [(ngModel)]="attTitle"
            [placeholder]="i18n.t('att.titlePlaceholder')"
            class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <label class="flex items-center justify-center rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700 cursor-pointer">
            + {{ i18n.t('att.uploadMultiTitle') }}
            <input
              type="file"
              accept="image/*,application/pdf"
              multiple
              class="hidden"
              (change)="handleAttachmentUpload($event)"
            />
          </label>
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

    <!-- Rate & Feedback Modal -->
    @if (reviewTarget(); as target) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
          <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.t('review.rateDoctor') }}</h3>
          <p class="text-xs text-slate-500">{{ i18n.pick(target.doctorName) }}</p>

          <div class="flex items-center justify-center gap-2 py-2">
            @for (star of [1, 2, 3, 4, 5]; track star) {
              <button
                type="button"
                (click)="reviewRating.set(star)"
                class="text-3xl transition hover:scale-110 cursor-pointer"
                [class]="star <= reviewRating() ? 'text-amber-400' : 'text-slate-200'"
              >
                ★
              </button>
            }
          </div>

          <textarea
            rows="3"
            [(ngModel)]="reviewComment"
            [placeholder]="i18n.t('review.commentPlaceholder')"
            class="w-full rounded-xl border border-slate-200 p-3 text-sm"
          ></textarea>

          <div class="flex justify-end gap-2">
            <button
              type="button"
              (click)="reviewTarget.set(null)"
              class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
            >
              {{ i18n.t('common.cancel') }}
            </button>
            <button
              type="button"
              [disabled]="!reviewComment.trim()"
              (click)="submitReview()"
              class="rounded-xl bg-amber-500 px-5 py-2 text-xs font-extrabold text-white disabled:opacity-40 cursor-pointer"
            >
              {{ i18n.t('review.submitBtn') }}
            </button>
          </div>
        </div>
      </div>
    }

    <app-prescription-modal [prescription]="previewRx()" (closed)="previewRx.set(null)" />
    <app-attachment-modal [attachment]="previewAttachment()" (closed)="previewAttachment.set(null)" />
  `
})
export class PatientAppointmentsComponent {
  readonly i18n = inject(I18nService);
  readonly apptService = inject(AppointmentService);
  private readonly auth = inject(AuthService);
  private readonly clinicService = inject(ClinicService);
  private readonly rxService = inject(PrescriptionService);
  private readonly attService = inject(AttachmentService);
  private readonly reviewService = inject(ReviewService);
  private readonly toast = inject(ToastService);

  readonly activeTab = signal<'upcoming' | 'past'>('upcoming');

  readonly previewRx = signal<Prescription | null>(null);
  readonly previewAttachment = signal<MedicalAttachment | null>(null);
  readonly rescheduleTarget = signal<Appointment | null>(null);
  readonly newDate = signal<string>('');
  readonly newTime = signal<string>('');
  readonly cancelTarget = signal<Appointment | null>(null);
  readonly uploadTarget = signal<Appointment | null>(null);
  readonly reviewTarget = signal<Appointment | null>(null);
  readonly reviewRating = signal<number>(5);

  cancelReason = '';
  attCategory: AttachmentCategory = 'xray';
  attTitle = '';
  reviewComment = '';

  readonly myAppointments = computed(() => {
    const user = this.auth.currentUser();
    return user ? this.apptService.getByPatient(user.id) : [];
  });

  readonly upcomingList = computed(() =>
    this.myAppointments().filter((a) => this.apptService.isUpcoming(a))
  );

  readonly pastList = computed(() =>
    this.myAppointments().filter((a) => !this.apptService.isUpcoming(a))
  );

  readonly displayedList = computed(() =>
    this.activeTab() === 'upcoming' ? this.upcomingList() : this.pastList()
  );

  readonly rescheduleScheduleGroups = computed(() => {
    const target = this.rescheduleTarget();
    return target
      ? this.clinicService.getPatientScheduleOptions(target.doctorId)
      : { fixedDays: [], variableDates: [] };
  });

  readonly rescheduleSlots = computed(() => {
    const target = this.rescheduleTarget();
    const d = this.newDate();
    if (!target || !d) return [];
    return this.clinicService.getAvailableSlots(target.doctorId, d);
  });

  formatDayName(dateStr: string): string {
    const [y, m, d] = dateStr.split('-').map(Number);
    const day = new Date(y, m - 1, d).getDay();
    const ar = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return this.i18n.lang() === 'ar' ? ar[day] : en[day];
  }

  getRx(apptId: string): Prescription | undefined {
    return this.rxService.getByAppointment(apptId);
  }

  getAttachments(apptId: string): MedicalAttachment[] {
    return this.attService.getByAppointment(apptId);
  }

  getReview(apptId: string) {
    return this.reviewService.getReviewByAppointment(apptId);
  }

  openReschedule(appt: Appointment): void {
    this.rescheduleTarget.set(appt);
    const groups = this.clinicService.getPatientScheduleOptions(appt.doctorId);
    const firstDate = groups.fixedDays[0]?.date ?? groups.variableDates[0]?.date ?? '';
    this.newDate.set(firstDate);
    this.newTime.set('');
  }

  onNewDate(date: string): void {
    this.newDate.set(date);
    this.newTime.set('');
  }

  async confirmReschedule(): Promise<void> {
    const target = this.rescheduleTarget();
    if (!target || !this.newTime()) return;
    try {
      await this.apptService.rescheduleAppointment({
        appointmentId: target.id,
        newDate: this.newDate(),
        newTime: this.newTime(),
        requestedBy: 'patient'
      });
      this.toast.success(
        this.i18n.lang() === 'ar' ? 'تم تغيير الموعد بنجاح' : 'Appointment rescheduled'
      );
      this.rescheduleTarget.set(null);
    } catch {
      this.toast.error(this.i18n.t('appt.policyLocked'));
    }
  }

  openCancel(appt: Appointment): void {
    this.cancelReason = '';
    this.cancelTarget.set(appt);
  }

  async confirmCancel(): Promise<void> {
    const target = this.cancelTarget();
    if (!target) return;
    try {
      await this.apptService.cancelAppointment({
        appointmentId: target.id,
        reason: this.cancelReason || 'Cancelled by patient',
        cancelledBy: 'patient'
      });
      this.toast.success(
        this.i18n.lang() === 'ar' ? 'تم إلغاء الحجز بنجاح' : 'Appointment cancelled'
      );
      this.cancelTarget.set(null);
    } catch {
      this.toast.error(this.i18n.t('appt.policyLocked'));
    }
  }

  openUploadModal(appt: Appointment): void {
    this.attTitle = '';
    this.uploadTarget.set(appt);
  }

  async handleAttachmentUpload(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const target = this.uploadTarget();
    const user = this.auth.currentUser();
    if (!files.length || !target || !user) return;

    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file);
      await this.attService.uploadAttachment({
        patientId: user.id,
        appointmentId: target.id,
        doctorId: target.doctorId,
        uploadedByRole: 'patient',
        category: this.attCategory,
        title: this.attTitle.trim() ? `${this.attTitle.trim()} - ${file.name}` : file.name,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileSizeBytes: file.size,
        dataUrl
      });
    }
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تم رفع الملفات وإرسالها للطبيب' : 'Medical files uploaded for doctor'
    );
    this.uploadTarget.set(null);
  }

  openReviewModal(appt: Appointment): void {
    this.reviewRating.set(5);
    this.reviewComment = '';
    this.reviewTarget.set(appt);
  }

  async submitReview(): Promise<void> {
    const target = this.reviewTarget();
    const user = this.auth.currentUser();
    if (!target || !user) return;
    await this.reviewService.submitReview({
      appointmentId: target.id,
      doctorId: target.doctorId,
      patientId: user.id,
      patientName: this.i18n.pick(user.name),
      patientAvatarUrl: user.avatarUrl,
      rating: this.reviewRating(),
      comment: this.reviewComment
    });
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'شكراً لتقييمك! تم نشر رأيك على بروفايل الطبيب' : 'Thank you! Review published.'
    );
    this.reviewTarget.set(null);
  }
}
