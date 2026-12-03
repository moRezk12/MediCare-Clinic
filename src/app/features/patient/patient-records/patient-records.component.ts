import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AttachmentCategory, MedicalAttachment, Prescription } from '../../../core/models';
import {
  AttachmentService,
  AuthService,
  I18nService,
  PrescriptionService,
  ToastService
} from '../../../core/services';
import { formatBytes, readFileAsDataUrl } from '../../../core/utils/file-reader.util';
import { AttachmentModalComponent } from '../../../shared/components/attachment-modal/attachment-modal.component';
import { PrescriptionModalComponent } from '../../../shared/components/prescription-modal/prescription-modal.component';

@Component({
  selector: 'app-patient-records',
  standalone: true,
  imports: [FormsModule, AttachmentModalComponent, PrescriptionModalComponent],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('nav.myRecords') }}</h1>
        <p class="text-xs text-slate-500 mt-1">
          {{ i18n.lang() === 'ar'
            ? 'ملفك الطبي الشامل: ارفع الأشعة والتحاليل واستعرض كل الروشتات الصادرة من الأطباء'
            : 'Your medical vault: upload X-rays & lab tests and access all issued prescriptions' }}
        </p>
      </div>

      <!-- Quick Upload Card -->
      <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h2 class="text-base font-extrabold text-slate-900">{{ i18n.t('att.uploadTitle') }}</h2>
        <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            [(ngModel)]="category"
            class="rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold outline-none"
          >
            <option value="xray">{{ i18n.t('att.xray') }}</option>
            <option value="lab">{{ i18n.t('att.lab') }}</option>
            <option value="report">{{ i18n.t('att.report') }}</option>
          </select>
          <input
            type="text"
            [(ngModel)]="title"
            [placeholder]="i18n.t('att.titlePlaceholder')"
            class="sm:col-span-2 rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs outline-none focus:border-teal-500"
          />
          <label class="flex cursor-pointer items-center justify-center rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700">
            + {{ i18n.lang() === 'ar' ? 'اختر ملف للرفع' : 'Choose File' }}
            <input type="file" accept="image/*,application/pdf" (change)="uploadFile($event)" class="hidden" />
          </label>
        </div>
      </div>

      <!-- Two Columns: Prescriptions & Attachments -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Prescriptions -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 class="text-base font-extrabold text-slate-900">
            {{ i18n.lang() === 'ar' ? 'الروشتات الطبية' : 'Prescriptions' }} ({{ prescriptions().length }})
          </h2>
          @if (prescriptions().length === 0) {
            <p class="text-xs text-slate-400 py-6 text-center">{{ i18n.t('common.noData') }}</p>
          } @else {
            <div class="space-y-3">
              @for (rx of prescriptions(); track rx.id) {
                <div class="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 hover:border-teal-300 transition">
                  <div class="min-w-0">
                    <span class="inline-block rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 uppercase mb-1">
                      {{ rx.format }}
                    </span>
                    <p class="truncate text-sm font-extrabold text-slate-900">{{ i18n.pick(rx.doctorName) }}</p>
                    <p class="truncate text-xs text-slate-500">{{ rx.diagnosis || i18n.pick(rx.clinicName) }} • {{ rx.issuedAt }}</p>
                  </div>
                  <button
                    type="button"
                    (click)="selectedRx.set(rx)"
                    class="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer shrink-0"
                  >
                    {{ i18n.t('common.view') }}
                  </button>
                </div>
              }
            </div>
          }
        </div>

        <!-- Uploaded Scans & Labs -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 class="text-base font-extrabold text-slate-900">
            {{ i18n.t('appt.attachedFiles') }} ({{ attachments().length }})
          </h2>
          @if (attachments().length === 0) {
            <p class="text-xs text-slate-400 py-6 text-center">{{ i18n.t('common.noData') }}</p>
          } @else {
            <div class="space-y-3">
              @for (att of attachments(); track att.id) {
                <div class="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 hover:border-sky-300 transition">
                  <div class="min-w-0">
                    <span class="inline-block rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 mb-1">
                      {{ i18n.t('att.' + att.category) }}
                    </span>
                    <p class="truncate text-sm font-extrabold text-slate-900">{{ att.title }}</p>
                    <p class="truncate text-xs text-slate-500">{{ att.fileName }} • {{ formatSize(att.fileSizeBytes) }}</p>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      (click)="selectedAtt.set(att)"
                      class="rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                    >
                      {{ i18n.t('common.view') }}
                    </button>
                    <button
                      type="button"
                      (click)="deleteAtt(att.id)"
                      class="rounded-xl border border-rose-200 px-2.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>

    <app-prescription-modal [prescription]="selectedRx()" (closed)="selectedRx.set(null)" />
    <app-attachment-modal [attachment]="selectedAtt()" (closed)="selectedAtt.set(null)" />
  `
})
export class PatientRecordsComponent {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly prescriptionService = inject(PrescriptionService);
  private readonly toast = inject(ToastService);

  category: AttachmentCategory = 'xray';
  title = '';

  readonly selectedRx = signal<Prescription | null>(null);
  readonly selectedAtt = signal<MedicalAttachment | null>(null);

  readonly attachments = computed(() => {
    const user = this.auth.currentUser();
    return user ? this.attachmentService.getByPatient(user.id) : [];
  });

  readonly prescriptions = computed(() => {
    const user = this.auth.currentUser();
    return user ? this.prescriptionService.getByPatient(user.id) : [];
  });

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  async uploadFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const user = this.auth.currentUser();
    if (!file || !user) return;

    const dataUrl = await readFileAsDataUrl(file);
    await this.attachmentService.uploadAttachment({
      patientId: user.id,
      category: this.category,
      title: this.title.trim() || file.name,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSizeBytes: file.size,
      dataUrl
    });
    this.title = '';
    input.value = '';
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم حفظ الملف في سجلك الطبي' : 'File saved to your records');
  }

  async deleteAtt(id: string): Promise<void> {
    await this.attachmentService.deleteAttachment(id);
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم الحذف' : 'Deleted');
  }
}
