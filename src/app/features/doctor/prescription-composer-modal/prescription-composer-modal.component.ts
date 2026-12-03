import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Appointment, AttachmentCategory, MedicationItem, PrescriptionFormat } from '../../../core/models';
import { I18nService, PrescriptionService, ToastService } from '../../../core/services';
import { formatBytes, readFileAsDataUrl } from '../../../core/utils/file-reader.util';

interface DoctorAttachedScan {
  category: AttachmentCategory;
  title: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  dataUrl: string;
}

@Component({
  selector: 'app-prescription-composer-modal',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './prescription-composer-modal.component.html',
  styleUrl: './prescription-composer-modal.component.css'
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
  readonly attachedScans = signal<DoctorAttachedScan[]>([]);

  diagnosis = '';
  plainTextBody = '';
  generalInstructions = '';
  scanCategory: AttachmentCategory = 'lab';
  scanTitle = '';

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

  async onScansSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file);
      this.attachedScans.update((list) => [
        ...list,
        {
          category: this.scanCategory,
          title: this.scanTitle.trim() ? `${this.scanTitle.trim()} - ${file.name}` : file.name,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSizeBytes: file.size,
          dataUrl
        }
      ]);
    }
    this.scanTitle = '';
    input.value = '';
  }

  removeScan(idx: number): void {
    this.attachedScans.update((list) => list.filter((_, i) => i !== idx));
  }

  formatSize(bytes: number): string {
    return formatBytes(bytes);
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
      mimeType: this.mimeType() || undefined,
      additionalAttachments: this.attachedScans().map((sc) => ({
        ...sc,
        uploadedByRole: 'doctor'
      }))
    });
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تم إرسال الروشتة والمرفقات للمريض بنجاح' : 'Prescription & attachments sent'
    );
    this.saved.emit();
  }
}
