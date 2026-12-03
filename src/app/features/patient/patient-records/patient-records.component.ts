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
  imports: [FormsModule, PrescriptionModalComponent, AttachmentModalComponent],
  templateUrl: './patient-records.component.html',
  styleUrl: './patient-records.component.css'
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
