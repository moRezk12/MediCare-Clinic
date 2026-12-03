import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Prescription } from '../../../core/models';
import { I18nService } from '../../../core/services';
import {
  generatePrescriptionPdfPreviewWindow,
  triggerDataUrlDownload
} from '../../../core/utils/file-reader.util';

@Component({
  selector: 'app-prescription-modal',
  standalone: true,
  template: `
    @if (prescription) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
          <!-- Header -->
          <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h3 class="text-lg font-extrabold text-slate-900">
                {{ i18n.pick(prescription.clinicName) }}
              </h3>
              <p class="text-xs font-medium text-teal-700">
                {{ i18n.pick(prescription.doctorName) }} • {{ prescription.issuedAt }}
              </p>
            </div>
            <button
              type="button"
              (click)="closed.emit()"
              class="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <!-- Body -->
          <div class="p-6 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-4 border border-slate-200/80">
              <div>
                <span class="text-xs text-slate-500">{{ i18n.lang() === 'ar' ? 'المريض' : 'Patient' }}:</span>
                <p class="font-bold text-slate-900">{{ prescription.patientName }}</p>
              </div>
              <span class="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800 uppercase">
                {{ prescription.format }}
              </span>
            </div>

            @if (prescription.diagnosis) {
              <div>
                <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  {{ i18n.t('doc.diagnosis') }}
                </h4>
                <p class="rounded-xl bg-teal-50/70 p-3 text-sm font-semibold text-teal-950 border border-teal-100">
                  {{ prescription.diagnosis }}
                </p>
              </div>
            }

            @if (prescription.format === 'image' && prescription.fileUrl) {
              <div class="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                <img
                  [src]="prescription.fileUrl"
                  [alt]="prescription.fileName || 'Prescription'"
                  class="mx-auto max-h-96 w-auto rounded-lg object-contain"
                />
              </div>
            }

            @if (prescription.format === 'pdf' && prescription.fileUrl) {
              <div class="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center space-y-3">
                <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 font-bold">
                  PDF
                </div>
                <p class="text-sm font-bold text-slate-800">
                  {{ prescription.fileName || 'prescription.pdf' }}
                </p>
                <button
                  type="button"
                  (click)="downloadUploadedFile()"
                  class="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                >
                  {{ i18n.t('common.download') }} PDF
                </button>
              </div>
            }

            @if (prescription.medications.length) {
              <div>
                <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  {{ i18n.t('doc.medications') }}
                </h4>
                <div class="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  @for (med of prescription.medications; track $index) {
                    <div class="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p class="font-bold text-slate-900 text-sm">{{ med.name }}</p>
                        @if (med.instructions) {
                          <p class="text-xs text-slate-500">{{ med.instructions }}</p>
                        }
                      </div>
                      <div class="flex flex-wrap gap-1.5 text-xs">
                        <span class="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700">{{ med.dosage }}</span>
                        <span class="rounded-md bg-teal-50 px-2 py-1 font-medium text-teal-700">{{ med.frequency }}</span>
                        <span class="rounded-md bg-sky-50 px-2 py-1 font-medium text-sky-700">{{ med.duration }}</span>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }

            @if (prescription.plainTextBody) {
              <div class="whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-800">
                {{ prescription.plainTextBody }}
              </div>
            }

            @if (prescription.generalInstructions) {
              <div class="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                <h4 class="text-xs font-bold text-amber-900 mb-1">{{ i18n.t('doc.generalNotes') }}</h4>
                <p class="text-sm text-amber-950">{{ prescription.generalInstructions }}</p>
              </div>
            }
          </div>

          <!-- Footer -->
          <div class="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-6 py-4 bg-slate-50 rounded-b-2xl">
            @if (prescription.fileUrl) {
              <button
                type="button"
                (click)="downloadUploadedFile()"
                class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {{ i18n.t('common.download') }}
              </button>
            }
            <button
              type="button"
              (click)="printAsPdf()"
              class="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
            >
              {{ i18n.t('common.printPdf') }}
            </button>
            <button
              type="button"
              (click)="closed.emit()"
              class="rounded-xl bg-slate-200 px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-300 cursor-pointer"
            >
              {{ i18n.t('common.close') }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class PrescriptionModalComponent {
  readonly i18n = inject(I18nService);

  @Input() prescription: Prescription | null = null;
  @Output() closed = new EventEmitter<void>();

  printAsPdf(): void {
    if (!this.prescription) return;
    generatePrescriptionPdfPreviewWindow(this.prescription, this.i18n.lang());
  }

  downloadUploadedFile(): void {
    if (!this.prescription?.fileUrl) return;
    triggerDataUrlDownload(
      this.prescription.fileUrl,
      this.prescription.fileName || `prescription-${this.prescription.id}`
    );
  }
}
