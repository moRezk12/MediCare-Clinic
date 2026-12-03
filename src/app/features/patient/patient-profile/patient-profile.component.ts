import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MedicalAttachment, MedicalHistoryFile } from '../../../core/models';
import { AuthService, I18nService, ToastService } from '../../../core/services';
import { formatBytes, readFileAsDataUrl } from '../../../core/utils/file-reader.util';
import { AttachmentModalComponent } from '../../../shared/components/attachment-modal/attachment-modal.component';

@Component({
  selector: 'app-patient-profile',
  standalone: true,
  imports: [FormsModule, AttachmentModalComponent],
  templateUrl: './patient-profile.component.html',
  styleUrl: './patient-profile.component.css'
})
export class PatientProfileComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  nameAr = '';
  nameEn = '';
  phone = '';
  email = '';
  medicalHistoryText = '';
  readonly avatarUrl = signal<string | undefined>(undefined);
  readonly historyFiles = signal<MedicalHistoryFile[]>([]);
  readonly previewAtt = signal<MedicalAttachment | null>(null);

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (!user) return;
    this.nameAr = user.name.ar;
    this.nameEn = user.name.en;
    this.phone = user.phone;
    this.email = user.email;
    this.avatarUrl.set(user.avatarUrl);
    this.medicalHistoryText = user.medicalHistoryText || '';
    this.historyFiles.set([...(user.medicalHistoryFiles ?? [])]);
  }

  async onAvatarChange(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.avatarUrl.set(await readFileAsDataUrl(file));
  }

  async onAddHistoryFiles(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file);
      this.historyFiles.update((list) => [
        ...list,
        {
          id: `mh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title: file.name,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSizeBytes: file.size,
          dataUrl,
          uploadedAt: new Date().toISOString().slice(0, 10)
        }
      ]);
    }
    input.value = '';
  }

  removeFile(id: string): void {
    this.historyFiles.update((list) => list.filter((f) => f.id !== id));
  }

  previewFile(hf: MedicalHistoryFile): void {
    this.previewAtt.set({
      id: hf.id,
      patientId: this.auth.currentUser()?.id || '',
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

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  async save(): Promise<void> {
    const user = this.auth.currentUser();
    if (!user) return;
    await this.auth.updateUserProfile(user.id, {
      name: { ar: this.nameAr, en: this.nameEn || this.nameAr },
      phone: this.phone,
      avatarUrl: this.avatarUrl(),
      medicalHistoryText: this.medicalHistoryText,
      medicalHistoryFiles: this.historyFiles()
    });
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تم حفظ بياناتك وتاريخك المرضي بنجاح' : 'Profile & medical history saved'
    );
  }
}
