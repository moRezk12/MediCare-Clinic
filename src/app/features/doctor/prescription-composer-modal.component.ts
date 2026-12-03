import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Appointment, MedicationItem, PrescriptionFormat } from '../../core/models';
import { I18nService, PrescriptionService, ToastService } from '../../core/services';
import { readFileAsDataUrl } from '../../core/utils/file-reader.util';

@Component({
  selector: 'app-prescription-composer-modal',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div class="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.t('doc.sendRx') }}</h3>
            <p class="text-xs text-slate-500">
              {{ appointment.patientName }} • {{ appointment.date }} {{ appointment.time }}
            </p>
          </div>
          <button
            type="button"
            (click)="closed.emit()"
            class="rounded-xl p-2 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div class="p-6 space-y-5">
          <!-- Format Selector -->
          <div class="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
            <button
              type="button"
              (click)="format.set('text')"
              class="rounded-xl py-2 px-2 text-xs font-extrabold transition cursor-pointer"
              [class]="format() === 'text' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'"
            >
              {{ i18n.t('doc.rxFormatText') }}
            </button>
            <button
              type="button"
              (click)="format.set('image')"
              class="rounded-xl py-2 px-2 text-xs font-extrabold transition cursor-pointer"
              [class]="format() === 'image' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'"
            >
              {{ i18n.t('doc.rxFormatImage') }}
            </button>
            <button
              type="button"
              (click)="format.set('pdf')"
              class="rounded-xl py-2 px-2 text-xs font-extrabold transition cursor-pointer"
              [class]="format() === 'pdf' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'"
            >
              {{ i18n.t('doc.rxFormatPdf') }}
            </button>
          </div>

          <!-- Diagnosis -->
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">{{ i18n.t('doc.diagnosis') }}</label>
            <input
              type="text"
              [(ngModel)]="diagnosis"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>

          <!-- Text & Medications Format -->
          @if (format() === 'text') {
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <label class="text-xs font-extrabold text-slate-700">{{ i18n.t('doc.medications') }}</label>
                <button
                  type="button"
                  (click)="addMedication()"
                  class="rounded-lg bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 hover:bg-teal-100 cursor-pointer"
                >
                  + {{ i18n.t('doc.addMedication') }}
                </button>
              </div>

              @for (med of medications(); track $index) {
                <div class="grid sm:grid-cols-12 gap-2 rounded-2xl bg-slate-50 p-3 border border-slate-200/80">
                  <input
                    type="text"
                    [(ngModel)]="med.name"
                    [placeholder]="i18n.lang() === 'ar' ? 'اسم الدواء' : 'Medication'"
                    class="sm:col-span-4 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    [(ngModel)]="med.dosage"
                    [placeholder]="i18n.lang() === 'ar' ? 'الجرعة (قرص)' : 'Dosage'"
                    class="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    [(ngModel)]="med.frequency"
                    [placeholder]="i18n.lang() === 'ar' ? 'كل 12 ساعة' : '2x daily'"
                    class="sm:col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    [(ngModel)]="med.duration"
                    [placeholder]="i18n.lang() === 'ar' ? 'المدة' : 'Duration'"
                    class="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    (click)="removeMedication($index)"
                    class="sm:col-span-1 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              }

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1.5">
                  {{ i18n.lang() === 'ar' ? 'نص روشتة حُر (اختياري)' : 'Free Text Prescription (Optional)' }}
                </label>
                <textarea
                  rows="3"
                  [(ngModel)]="plainTextBody"
                  class="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-teal-500 focus:outline-none"
                ></textarea>
              </div>
            </div>
          }

          <!-- Image Upload Format -->
          @if (format() === 'image') {
            <div class="rounded-2xl border border-dashed border-teal-300 bg-teal-50/40 p-5 text-center space-y-3">
              <label class="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700 cursor-pointer">
                {{ i18n.lang() === 'ar' ? 'اختر صورة الروشتة' : 'Choose Prescription Image' }}
                <input type="file" accept="image/*" class="hidden" (change)="onFileSelected($event)" />
              </label>
              @if (fileUrl()) {
                <div class="mt-3">
                  <img [src]="fileUrl()" alt="Rx preview" class="mx-auto max-h-60 rounded-xl border border-slate-200" />
                  <p class="text-xs text-slate-600 mt-1">{{ fileName() }}</p>
                </div>
              }
            </div>
          }

          <!-- PDF Format -->
          @if (format() === 'pdf') {
            <div class="space-y-4">
              <div class="rounded-2xl border border-dashed border-sky-300 bg-sky-50/40 p-5 text-center space-y-2">
                <p class="text-xs font-bold text-slate-700">
                  {{ i18n.lang() === 'ar' ? 'ارفع ملف PDF جاهز أو اكتب التفاصيل بالأسفل ليتمكن المريض من طباعتها وحفظها كـ PDF' : 'Upload a PDF file OR write notes below for instant PDF generation' }}
                </p>
                <label class="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 cursor-pointer">
                  {{ i18n.lang() === 'ar' ? 'رفع ملف PDF' : 'Upload PDF File' }}
                  <input type="file" accept="application/pdf" class="hidden" (change)="onFileSelected($event)" />
                </label>
                @if (fileName()) {
                  <p class="text-xs font-bold text-emerald-700">✓ {{ fileName() }}</p>
                }
              </div>

              <textarea
                rows="3"
                [(ngModel)]="plainTextBody"
                [placeholder]="i18n.lang() === 'ar' ? 'محتوى الروشتة (سيتم توليده في قالب PDF تلقائياً)...' : 'Prescription details for generated PDF...'"
                class="w-full rounded-xl border border-slate-200 p-3 text-sm"
              ></textarea>
            </div>
          }

          <!-- General Instructions -->
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">{{ i18n.t('doc.generalNotes') }}</label>
            <textarea
              rows="2"
              [(ngModel)]="generalInstructions"
              class="w-full rounded-xl border border-slate-200 p-3 text-sm"
            ></textarea>
          </div>
        </div>

        <div class="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4 rounded-b-3xl">
          <button
            type="button"
            (click)="closed.emit()"
            class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
          >
            {{ i18n.t('common.cancel') }}
          </button>
          <button
            type="button"
            (click)="submit()"
            class="rounded-xl bg-teal-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-teal-700 cursor-pointer"
          >
            {{ i18n.t('doc.sendRxBtn') }}
          </button>
        </div>
      </div>
    </div>
  `
})
export class PrescriptionComposerModalComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly rxService = inject(PrescriptionService);
  private readonly toast = inject(ToastService);

  @Input({ required: true }) appointment!: Appointment;
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  readonly format = signal<PrescriptionFormat>('text');
  readonly medications = signal<MedicationItem[]>([
    { name: '', dosage: '1 tab', frequency: '2x daily', duration: '7 days' }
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
      this.diagnosis = existing.diagnosis || '';
      this.plainTextBody = existing.plainTextBody || '';
      this.generalInstructions = existing.generalInstructions || '';
      if (existing.medications.length) {
        this.medications.set(existing.medications.map((m) => ({ ...m })));
      }
      if (existing.fileUrl) {
        this.fileUrl.set(existing.fileUrl);
        this.fileName.set(existing.fileName || '');
        this.mimeType.set(existing.mimeType || '');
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

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    this.fileUrl.set(url);
    this.fileName.set(file.name);
    this.mimeType.set(file.type);
  }

  async submit(): Promise<void> {
    const cleanedMeds = this.medications().filter((m) => m.name.trim().length > 0);
    await this.rxService.createPrescription({
      appointmentId: this.appointment.id,
      patientId: this.appointment.patientId,
      patientName: this.appointment.patientName,
      doctorId: this.appointment.doctorId,
      format: this.format(),
      diagnosis: this.diagnosis.trim(),
      medications: this.format() === 'text' ? cleanedMeds : [],
      generalInstructions: this.generalInstructions.trim(),
      plainTextBody: this.plainTextBody.trim(),
      fileUrl: this.fileUrl() || undefined,
      fileName: this.fileName() || undefined,
      mimeType: this.mimeType() || undefined
    });
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تم إرسال الروشتة للمريض بنجاح' : 'Prescription sent to patient'
    );
    this.saved.emit();
  }
}
