import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AttachmentCategory, MedicalAttachment, Prescription } from '../../core/models';
import {
  AttachmentService,
  AuthService,
  I18nService,
  PrescriptionService,
  ToastService
} from '../../core/services';
import { formatBytes, readFileAsDataUrl } from '../../core/utils/file-reader.util';
import { AttachmentModalComponent } from '../../shared/components/attachment-modal/attachment-modal.component';
import { PrescriptionModalComponent } from '../../shared/components/prescription-modal/prescription-modal.component';

@Component({
  selector: 'app-patient-records',
  standalone: true,
  imports: [FormsModule, PrescriptionModalComponent, AttachmentModalComponent],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-7 sm:px-6 space-y-8">
      <!-- Upload Section -->
      <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h1 class="text-xl font-extrabold text-slate-900">{{ i18n.t('nav.myRecords') }}</h1>
        <div class="grid gap-3 sm:grid-cols-4 items-end rounded-2xl bg-slate-50 p-4 border border-slate-200/80">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.lang() === 'ar' ? 'النوع' : 'Category' }}</label>
            <select [(ngModel)]="category" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold">
              <option value="xray">{{ i18n.t('att.xray') }}</option>
              <option value="lab">{{ i18n.t('att.lab') }}</option>
              <option value="report">{{ i18n.t('att.report') }}</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.lang() === 'ar' ? 'عنوان الملف' : 'Document Title' }}</label>
            <input
              type="text"
              [(ngModel)]="title"
              [placeholder]="i18n.t('att.titlePlaceholder')"
              class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>
          <label class="flex items-center justify-center rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700 cursor-pointer">
            + {{ i18n.t('att.uploadMultiTitle') }}
            <input type="file" accept="image/*,application/pdf" multiple class="hidden" (change)="uploadFile($event)" />
          </label>
        </div>
      </div>

      <!-- Uploaded X-Rays & Lab Results (from Patient & Doctor) -->
      <section class="space-y-3">
        <h2 class="text-lg font-extrabold text-slate-900">
          {{ i18n.t('appt.attachedFiles') }} ({{ myAttachments().length }})
        </h2>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (att of myAttachments(); track att.id) {
            <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between gap-3">
              <div>
                <div class="flex items-center justify-between gap-2">
                  <span class="inline-block rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700">
                    {{ i18n.t('att.' + att.category) }}
                  </span>
                  <span
                    class="rounded-md px-2 py-0.5 text-[10px] font-bold"
                    [class]="att.uploadedByRole === 'doctor' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'"
                  >
                    {{ att.uploadedByRole === 'doctor' ? (i18n.lang() === 'ar' ? 'مُرسل من الطبيب' : 'From Doctor') : (i18n.lang() === 'ar' ? 'مرفوع منك' : 'Uploaded by You') }}
                  </span>
                </div>
                <h3 class="mt-2 font-extrabold text-slate-900 text-sm">{{ att.title }}</h3>
                <p class="text-xs text-slate-500 mt-0.5">{{ att.fileName }} • {{ formatSize(att.fileSizeBytes) }}</p>
              </div>
              <div class="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  (click)="previewAtt.set(att)"
                  class="text-xs font-extrabold text-teal-700 hover:underline cursor-pointer"
                >
                  {{ i18n.t('common.view') }}
                </button>
                <button
                  type="button"
                  (click)="deleteAtt(att.id)"
                  class="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  {{ i18n.t('common.delete') }}
                </button>
              </div>
            </div>
          } @empty {
            <p class="text-sm text-slate-500">{{ i18n.t('common.noData') }}</p>
          }
        </div>
      </section>

      <!-- Received Prescriptions -->
      <section class="space-y-3">
        <h2 class="text-lg font-extrabold text-slate-900">
          {{ i18n.lang() === 'ar' ? 'الروشتات الطبية المستلمة' : 'Received Prescriptions' }} ({{ myPrescriptions().length }})
        </h2>
        <div class="grid gap-4 sm:grid-cols-2">
          @for (rx of myPrescriptions(); track rx.id) {
            <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex items-center justify-between gap-4">
              <div>
                <span class="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 uppercase">
                  {{ rx.format }}
                </span>
                <h3 class="mt-1.5 font-extrabold text-slate-900">{{ i18n.pick(rx.doctorName) }}</h3>
                <p class="text-xs text-slate-500">{{ i18n.pick(rx.clinicName) }} • {{ rx.issuedAt }}</p>
                @if (rx.diagnosis) {
                  <p class="text-xs text-slate-700 mt-1">{{ rx.diagnosis }}</p>
                }
              </div>
              <button
                type="button"
                (click)="previewRx.set(rx)"
                class="shrink-0 rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 cursor-pointer"
              >
                {{ i18n.t('appt.viewRx') }}
              </button>
            </div>
          } @empty {
            <p class="text-sm text-slate-500">{{ i18n.t('common.noData') }}</p>
          }
        </div>
      </section>
    </div>

    <app-prescription-modal [prescription]="previewRx()" (closed)="previewRx.set(null)" />
    <app-attachment-modal [attachment]="previewAtt()" (closed)="previewAtt.set(null)" />
  `
})
export class PatientRecordsComponent {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly attService = inject(AttachmentService);
  private readonly rxService = inject(PrescriptionService);
  private readonly toast = inject(ToastService);

  category: AttachmentCategory = 'xray';
  title = '';

  readonly previewRx = signal<Prescription | null>(null);
  readonly previewAtt = signal<MedicalAttachment | null>(null);

  readonly myAttachments = computed(() => {
    const user = this.auth.currentUser();
    return user ? this.attService.getByPatient(user.id) : [];
  });

  readonly myPrescriptions = computed(() => {
    const user = this.auth.currentUser();
    return user ? this.rxService.getByPatient(user.id) : [];
  });

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  async uploadFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const user = this.auth.currentUser();
    if (!files.length || !user) return;

    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file);
      await this.attService.uploadAttachment({
        patientId: user.id,
        uploadedByRole: 'patient',
        category: this.category,
        title: this.title.trim() ? `${this.title.trim()} - ${file.name}` : file.name,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileSizeBytes: file.size,
        dataUrl
      });
    }
    this.title = '';
    input.value = '';
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم حفظ الملفات بنجاح' : 'Files uploaded');
  }

  async deleteAtt(id: string): Promise<void> {
    await this.attService.deleteAttachment(id);
    this.toast.info(this.i18n.lang() === 'ar' ? 'تم حذف الملف' : 'File removed');
  }
}
