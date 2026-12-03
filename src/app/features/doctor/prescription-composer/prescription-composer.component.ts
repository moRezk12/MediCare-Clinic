import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Appointment, MedicationItem, PrescriptionFormat } from '../../../core/models';
import { I18nService, PrescriptionService, ToastService } from '../../../core/services';
import {
  generatePrescriptionPdfPreviewWindow,
  readFileAsDataUrl
} from '../../../core/utils/file-reader.util';

@Component({
  selector: 'app-prescription-composer',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div class="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div class="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.t('doc.sendRx') }}</h3>
            <p class="text-xs text-slate-500">
              {{ appointment.patientName }} • #{{ appointment.bookingCode }}
            </p>
          </div>
          <button
            type="button"
            (click)="closed.emit()"
            class="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div class="p-6 space-y-5">
          <!-- Format Switcher -->
          <div class="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
            <button
              type="button"
              (click)="format.set('text')"
              class="rounded-xl py-2.5 text-xs font-extrabold transition cursor-pointer"
              [class.bg-white]="format() === 'text'"
              [class.text-teal-700]="format() === 'text'"
              [class.shadow-xs]="format() === 'text'"
            >
              📝 {{ i18n.t('doc.rxFormatText') }}
            </button>
            <button
              type="button"
              (click)="format.set('image')"
              class="rounded-xl py-2.5 text-xs font-extrabold transition cursor-pointer"
              [class.bg-white]="format() === 'image'"
              [class.text-teal-700]="format() === 'image'"
              [class.shadow-xs]="format() === 'image'"
            >
              🖼️ {{ i18n.t('doc.rxFormatImage') }}
            </button>
            <button
              type="button"
              (click)="format.set('pdf')"
              class="rounded-xl py-2.5 text-xs font-extrabold transition cursor-pointer"
              [class.bg-white]="format() === 'pdf'"
              [class.text-teal-700]="format() === 'pdf'"
              [class.shadow-xs]="format() === 'pdf'"
            >
              📄 {{ i18n.t('doc.rxFormatPdf') }}
            </button>
          </div>

          <!-- Diagnosis -->
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('doc.diagnosis') }}</label>
            <input
              type="text"
              [(ngModel)]="diagnosis"
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>

          <!-- Format: Text / Structured Meds -->
          @if (format() === 'text') {
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-extrabold text-slate-800">{{ i18n.t('doc.medications') }}</h4>
                <button
                  type="button"
                  (click)="addMedication()"
                  class="rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 cursor-pointer"
                >
                  + {{ i18n.t('doc.addMedication') }}
                </button>
              </div>

              @for (med of medications(); track $index) {
                <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                  <input
                    type="text"
                    [(ngModel)]="med.name"
                    [placeholder]="i18n.lang() === 'ar' ? 'اسم الدواء' : 'Drug name'"
                    class="sm:col-span-4 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                  />
                  <input
                    type="text"
                    [(ngModel)]="med.dosage"
                    [placeholder]="i18n.lang() === 'ar' ? 'الجرعة (قرص)' : 'Dosage'"
                    class="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                  />
                  <input
                    type="text"
                    [(ngModel)]="med.frequency"
                    [placeholder]="i18n.lang() === 'ar' ? 'التكرار (مرتين)' : 'Frequency'"
                    class="sm:col-span-3 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                  />
                  <div class="sm:col-span-3 flex gap-1.5">
                    <input
                      type="text"
                      [(ngModel)]="med.duration"
                      [placeholder]="i18n.lang() === 'ar' ? 'المدة' : 'Duration'"
                      class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                    />
                    <button
                      type="button"
                      (click)="removeMedication($index)"
                      class="rounded-xl px-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              }

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">
                  {{ i18n.lang() === 'ar' ? 'نص الروشتة الحر (اختياري)' : 'Free Text Prescription (Optional)' }}
                </label>
                <textarea
                  [(ngModel)]="plainTextBody"
                  rows="3"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                ></textarea>
              </div>
            </div>
          }

          <!-- Format: Image Upload -->
          @if (format() === 'image') {
            <div class="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <label class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-teal-300 bg-white p-6 text-center hover:bg-teal-50/40">
                <span class="text-sm font-extrabold text-teal-700">
                  {{ i18n.lang() === 'ar' ? 'اختر صورة الروشتة (PNG / JPG)' : 'Upload Prescription Image (PNG / JPG)' }}
                </span>
                <input type="file" accept="image/*" (change)="onFilePicked($event)" class="hidden" />
              </label>

              @if (fileUrl()) {
                <div class="rounded-xl border border-slate-200 bg-white p-3 text-center">
                  <img [src]="fileUrl()" alt="Rx Preview" class="mx-auto max-h-64 rounded-lg object-contain" />
                  <p class="mt-2 text-xs font-semibold text-slate-500">{{ fileName() }}</p>
                </div>
              }
            </div>
          }

          <!-- Format: PDF Upload or Generate -->
          @if (format() === 'pdf') {
            <div class="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <label class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-rose-300 bg-white p-6 text-center hover:bg-rose-50/30">
                <span class="text-sm font-extrabold text-rose-700">
                  {{ i18n.lang() === 'ar' ? 'رفع ملف روشتة جاهز بصيغة PDF' : 'Upload Existing Prescription PDF' }}
                </span>
                <input type="file" accept="application/pdf" (change)="onFilePicked($event)" class="hidden" />
              </label>

              @if (fileName()) {
                <div class="flex items-center justify-between rounded-xl bg-white border border-slate-200 px-4 py-2.5 text-xs font-bold">
                  <span>📄 {{ fileName() }}</span>
                  <span class="text-emerald-600">✓</span>
                </div>
              }

              <div class="border-t border-slate-200 pt-3">
                <p class="text-xs text-slate-600 mb-2">
                  {{ i18n.lang() === 'ar'
                    ? 'أو اكتب نص الروشتة وسيتم إرسالها مع إمكانية طباعتها وحفظها كـ PDF فوراً:'
                    : 'Or write the prescription text below to issue with instant PDF generation:' }}
                </p>
                <textarea
                  [(ngModel)]="plainTextBody"
                  rows="3"
                  class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none"
                ></textarea>
              </div>
            </div>
          }

          <!-- General Instructions -->
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('doc.generalNotes') }}</label>
            <input
              type="text"
              [(ngModel)]="generalInstructions"
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
            />
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4 rounded-b-3xl">
          <button
            type="button"
            (click)="closed.emit()"
            class="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 cursor-pointer"
          >
            {{ i18n.t('common.cancel') }}
          </button>
          <button
            type="button"
            (click)="sendPrescription(false)"
            class="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-teal-700 cursor-pointer"
          >
            {{ i18n.t('doc.sendRxBtn') }}
          </button>
          <button
            type="button"
            (click)="sendPrescription(true)"
            class="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 cursor-pointer"
          >
            {{ i18n.lang() === 'ar' ? 'إرسال + طباعة PDF' : 'Send & Print PDF' }}
          </button>
        </div>
      </div>
    </div>
  `
})
export class PrescriptionComposerComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly rxService = inject(PrescriptionService);
  private readonly toast = inject(ToastService);

  @Input({ required: true }) appointment!: Appointment;
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  readonly format = signal<PrescriptionFormat>('text');
  readonly medications = signal<MedicationItem[]>([
    { name: '', dosage: '', frequency: '', duration: '' }
  ]);
  readonly fileUrl = signal<string>('');
  readonly fileName = signal<string>('');
  readonly mimeType = signal<string>('');

  diagnosis = '';
  plainTextBody = '';
  generalInstructions = '';

  ngOnInit(): void {
    const existing = this.rxService.getByAppointment(this.appointment.id);
    if (existing) {
      this.format.set(existing.format);
      this.diagnosis = existing.diagnosis ?? '';
      this.plainTextBody = existing.plainTextBody ?? '';
      this.generalInstructions = existing.generalInstructions ?? '';
      if (existing.medications.length) {
        this.medications.set(existing.medications.map((m) => ({ ...m })));
      }
      if (existing.fileUrl) {
        this.fileUrl.set(existing.fileUrl);
        this.fileName.set(existing.fileName ?? '');
        this.mimeType.set(existing.mimeType ?? '');
      }
    }
  }

  addMedication(): void {
    this.medications.update((list) => [
      ...list,
      { name: '', dosage: '', frequency: '', duration: '' }
    ]);
  }

  removeMedication(idx: number): void {
    this.medications.update((list) => list.filter((_, i) => i !== idx));
  }

  async onFilePicked(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    this.fileUrl.set(url);
    this.fileName.set(file.name);
    this.mimeType.set(file.type);
  }

  async sendPrescription(printAfter: boolean): Promise<void> {
    const cleanMeds = this.medications().filter((m) => m.name.trim().length > 0);

    const rx = await this.rxService.createPrescription({
      appointmentId: this.appointment.id,
      patientId: this.appointment.patientId,
      patientName: this.appointment.patientName,
      doctorId: this.appointment.doctorId,
      format: this.format(),
      diagnosis: this.diagnosis.trim() || undefined,
      medications: this.format() === 'text' ? cleanMeds : [],
      plainTextBody: this.plainTextBody.trim() || undefined,
      generalInstructions: this.generalInstructions.trim() || undefined,
      fileUrl: this.format() !== 'text' ? this.fileUrl() || undefined : undefined,
      fileName: this.format() !== 'text' ? this.fileName() || undefined : undefined,
      mimeType: this.format() !== 'text' ? this.mimeType() || undefined : undefined
    });

    this.toast.success(
      this.i18n.lang() === 'ar'
        ? 'تم إرسال الروشتة للمريض بنجاح'
        : 'Prescription sent to patient'
    );

    if (printAfter) {
      generatePrescriptionPdfPreviewWindow(rx, this.i18n.lang());
    }
    this.saved.emit();
  }
}
