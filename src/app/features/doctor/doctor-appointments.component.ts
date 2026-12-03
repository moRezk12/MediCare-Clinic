import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Appointment,
  MedicalAttachment,
  MedicalHistoryFile,
  Prescription,
  UserAccount
} from '../../core/models';
import {
  AppointmentService,
  AttachmentService,
  AuthService,
  I18nService,
  PrescriptionService,
  ToastService
} from '../../core/services';
import { AttachmentModalComponent } from '../../shared/components/attachment-modal/attachment-modal.component';
import { PrescriptionModalComponent } from '../../shared/components/prescription-modal/prescription-modal.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { PrescriptionComposerModalComponent } from './prescription-composer-modal.component';

@Component({
  selector: 'app-doctor-appointments',
  standalone: true,
  imports: [
    FormsModule,
    StatusBadgeComponent,
    PrescriptionComposerModalComponent,
    PrescriptionModalComponent,
    AttachmentModalComponent
  ],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-7 sm:px-6 space-y-6">
      <!-- Stats Row -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p class="text-xs font-bold text-slate-500">{{ i18n.t('doc.statsToday') }}</p>
          <p class="mt-1 text-2xl font-extrabold text-slate-900">{{ todayCount() }}</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p class="text-xs font-bold text-slate-500">{{ i18n.t('doc.statsUpcoming') }}</p>
          <p class="mt-1 text-2xl font-extrabold text-teal-700">{{ upcomingList().length }}</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p class="text-xs font-bold text-slate-500">{{ i18n.t('doc.statsCompleted') }}</p>
          <p class="mt-1 text-2xl font-extrabold text-emerald-700">{{ completedCount() }}</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p class="text-xs font-bold text-slate-500">{{ i18n.t('doc.statsRx') }}</p>
          <p class="mt-1 text-2xl font-extrabold text-indigo-700">{{ rxCount() }}</p>
        </div>
      </div>

      <!-- Filter + Tabs -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="inline-flex rounded-2xl bg-slate-200/70 p-1 self-start">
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

        <input
          type="text"
          [ngModel]="search()"
          (ngModelChange)="search.set($event)"
          [placeholder]="i18n.t('common.search')"
          class="w-full sm:w-72 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-teal-500 focus:outline-none"
        />
      </div>

      <!-- Appointments List -->
      <div class="space-y-4">
        @for (appt of filteredList(); track appt.id) {
          @let files = getAttachments(appt.id);
          @let rx = getRx(appt.id);
          @let patientUser = getPatientUser(appt.patientId);

          <div class="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div class="flex items-start gap-3.5">
                @if (patientUser?.avatarUrl) {
                  <img [src]="patientUser!.avatarUrl" alt="" class="h-12 w-12 shrink-0 rounded-2xl object-cover border border-slate-200" />
                } @else {
                  <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 font-extrabold">
                    {{ appt.patientName.slice(0, 1) }}
                  </div>
                }

                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded-lg bg-slate-900 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                      #{{ appt.bookingCode }}
                    </span>
                    <span
                      class="rounded-lg px-2 py-0.5 text-[11px] font-bold"
                      [class]="appt.visitType === 'follow_up' ? 'bg-emerald-50 text-emerald-800' : 'bg-sky-50 text-sky-800'"
                    >
                      {{ appt.visitType === 'follow_up' ? i18n.t('visit.followUp') : i18n.t('visit.consultation') }}
                    </span>
                    @if (appt.queueNumber) {
                      <span class="rounded-lg bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                        {{ i18n.lang() === 'ar' ? 'دور رقم' : 'Queue' }} #{{ appt.queueNumber }}
                      </span>
                    }
                    <app-status-badge
                      [appointmentStatus]="appt.status"
                      [paymentStatus]="appt.paymentStatus"
                    />
                  </div>
                  <h3 class="text-lg font-extrabold text-slate-900">{{ appt.patientName }}</h3>
                  <p class="text-xs text-slate-500">{{ appt.patientPhone }} • {{ appt.reasonForVisit }}</p>
                </div>
              </div>

              <div class="flex items-center gap-4 rounded-2xl bg-slate-50 px-4 py-3 border border-slate-200/70">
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

            <!-- Patient Uploads + Doctor Actions -->
            <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div class="flex flex-wrap items-center gap-2">
                @if (patientUser && (patientUser.medicalHistoryText || patientUser.medicalHistoryFiles?.length)) {
                  <button
                    type="button"
                    (click)="inspectPatientHistory.set(patientUser)"
                    class="rounded-xl bg-purple-50 border border-purple-200 px-3 py-1.5 text-xs font-extrabold text-purple-800 hover:bg-purple-100 cursor-pointer"
                  >
                    📋 {{ i18n.t('medHistory.viewPatientHistory') }}
                  </button>
                }

                @for (file of files; track file.id) {
                  <button
                    type="button"
                    (click)="previewAttachment.set(file)"
                    class="rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer"
                    [class]="file.uploadedByRole === 'doctor' ? 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100' : 'bg-sky-50 text-sky-800 hover:bg-sky-100'"
                  >
                    {{ file.uploadedByRole === 'doctor' ? '👨‍⚕️' : '🩺' }} {{ file.title }}
                  </button>
                } @empty {
                  <span class="text-xs text-slate-400">
                    {{ i18n.lang() === 'ar' ? 'لا توجد أشعة/تحاليل مرفقة للحجز' : 'No appointment scans attached' }}
                  </span>
                }
              </div>

              <div class="flex flex-wrap items-center gap-2">
                @if (appt.status === 'confirmed' || appt.status === 'checked_in') {
                  <button
                    type="button"
                    (click)="setStatus(appt.id, 'in_progress')"
                    class="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-amber-600 cursor-pointer"
                  >
                    {{ i18n.t('doc.startVisit') }}
                  </button>
                }
                @if (appt.status === 'in_progress') {
                  <button
                    type="button"
                    (click)="setStatus(appt.id, 'completed')"
                    class="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    {{ i18n.t('doc.completeVisit') }}
                  </button>
                }

                @if (appt.status !== 'cancelled') {
                  <button
                    type="button"
                    (click)="composerTarget.set(appt)"
                    class="rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-teal-700 cursor-pointer"
                  >
                    💊 {{ rx ? i18n.t('doc.editRx') : i18n.t('doc.sendRx') }}
                  </button>
                }

                @if (rx) {
                  <button
                    type="button"
                    (click)="previewRx.set(rx)"
                    class="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {{ i18n.t('appt.viewRx') }}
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

    <!-- Patient Medical History Modal -->
    @if (inspectPatientHistory(); as pat) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-5">
          <div class="flex items-center justify-between border-b border-slate-100 pb-4">
            <div class="flex items-center gap-3">
              @if (pat.avatarUrl) {
                <img [src]="pat.avatarUrl" alt="" class="h-12 w-12 rounded-2xl object-cover" />
              } @else {
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-800 font-extrabold">
                  {{ i18n.pick(pat.name).slice(0, 1) }}
                </div>
              }
              <div>
                <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.pick(pat.name) }}</h3>
                <p class="text-xs text-slate-500">{{ pat.phone }} • {{ i18n.t('medHistory.title') }}</p>
              </div>
            </div>
            <button type="button" (click)="inspectPatientHistory.set(null)" class="text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
          </div>

          <div class="rounded-2xl bg-purple-50/70 border border-purple-200 p-4">
            <h4 class="text-xs font-extrabold text-purple-900 mb-1.5">{{ i18n.t('medHistory.title') }}</h4>
            <p class="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {{ pat.medicalHistoryText || (i18n.lang() === 'ar' ? 'لم يكتب المريض تفاصيل نصية' : 'No written medical history') }}
            </p>
          </div>

          @if (pat.medicalHistoryFiles?.length) {
            <div class="space-y-2">
              <h4 class="text-xs font-extrabold text-slate-700">{{ i18n.lang() === 'ar' ? 'مستندات وصور التاريخ المرضي' : 'Medical History Documents' }}</h4>
              @for (hf of pat.medicalHistoryFiles; track hf.id) {
                <div class="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                  <span class="text-xs font-bold text-slate-800">{{ hf.title }}</span>
                  <button type="button" (click)="previewHistoryFile(pat.id, hf)" class="text-xs font-extrabold text-teal-700 hover:underline cursor-pointer">
                    {{ i18n.t('common.view') }}
                  </button>
                </div>
              }
            </div>
          }

          <div class="flex justify-end">
            <button type="button" (click)="inspectPatientHistory.set(null)" class="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white cursor-pointer">
              {{ i18n.t('common.close') }}
            </button>
          </div>
        </div>
      </div>
    }

    @if (composerTarget(); as target) {
      <app-prescription-composer-modal
        [appointment]="target"
        (closed)="composerTarget.set(null)"
        (saved)="composerTarget.set(null)"
      />
    }

    <app-prescription-modal [prescription]="previewRx()" (closed)="previewRx.set(null)" />
    <app-attachment-modal [attachment]="previewAttachment()" (closed)="previewAttachment.set(null)" />
  `
})
export class DoctorAppointmentsComponent {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly apptService = inject(AppointmentService);
  private readonly attService = inject(AttachmentService);
  private readonly rxService = inject(PrescriptionService);
  private readonly toast = inject(ToastService);

  readonly activeTab = signal<'upcoming' | 'past'>('upcoming');
  readonly search = signal('');
  readonly composerTarget = signal<Appointment | null>(null);
  readonly previewRx = signal<Prescription | null>(null);
  readonly previewAttachment = signal<MedicalAttachment | null>(null);
  readonly inspectPatientHistory = signal<UserAccount | null>(null);

  private readonly doctorId = computed(() => this.auth.currentUser()?.doctorId || '');

  readonly allMine = computed(() => {
    const id = this.doctorId();
    return id ? this.apptService.getByDoctor(id) : [];
  });

  readonly upcomingList = computed(() =>
    this.allMine().filter((a) => this.apptService.isUpcoming(a))
  );

  readonly pastList = computed(() =>
    this.allMine().filter((a) => !this.apptService.isUpcoming(a))
  );

  readonly filteredList = computed(() => {
    const q = this.search().trim().toLowerCase();
    const base = this.activeTab() === 'upcoming' ? this.upcomingList() : this.pastList();
    if (!q) return base;
    return base.filter(
      (a) =>
        a.patientName.toLowerCase().includes(q) ||
        a.bookingCode.toLowerCase().includes(q) ||
        a.patientPhone.includes(q)
    );
  });

  readonly todayCount = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return this.allMine().filter((a) => a.date === today && a.status !== 'cancelled').length;
  });

  readonly completedCount = computed(
    () => this.allMine().filter((a) => a.status === 'completed').length
  );

  readonly rxCount = computed(() => {
    const id = this.doctorId();
    return id ? this.rxService.getByDoctor(id).length : 0;
  });

  getAttachments(apptId: string): MedicalAttachment[] {
    return this.attService.getByAppointment(apptId);
  }

  getRx(apptId: string): Prescription | undefined {
    return this.rxService.getByAppointment(apptId);
  }

  getPatientUser(patientId: string): UserAccount | undefined {
    return this.auth.getUserById(patientId);
  }

  previewHistoryFile(patientId: string, hf: MedicalHistoryFile): void {
    this.previewAttachment.set({
      id: hf.id,
      patientId,
      uploadedByRole: 'patient',
      category: 'report',
      title: hf.title,
      fileName: hf.fileName,
      mimeType: hf.mimeType,
      fileSizeBytes: hf.fileSizeBytes,
      dataUrl: hf.dataUrl,
      uploadedAt: hf.uploadedAt
    });
  }

  async setStatus(apptId: string, status: Appointment['status']): Promise<void> {
    await this.apptService.updateStatus(apptId, status);
    this.toast.success(this.i18n.t('status.' + status));
  }
}
