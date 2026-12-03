import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MedicalAttachment, MedicalHistoryFile } from '../../core/models';
import { AuthService, I18nService, ToastService } from '../../core/services';
import { formatBytes, readFileAsDataUrl } from '../../core/utils/file-reader.util';
import { AttachmentModalComponent } from '../../shared/components/attachment-modal/attachment-modal.component';

@Component({
  selector: 'app-patient-profile',
  standalone: true,
  imports: [FormsModule, AttachmentModalComponent],
  template: `
    <div class="mx-auto max-w-4xl px-4 py-7 sm:px-6 space-y-6">
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('nav.myProfile') }}</h1>
        <button
          type="button"
          (click)="save()"
          class="rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-teal-700 cursor-pointer"
        >
          {{ i18n.t('common.save') }}
        </button>
      </div>

      <!-- Profile Photo & Basic Info -->
      <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div class="flex flex-wrap items-center gap-5 pb-5 border-b border-slate-100">
          @if (avatarUrl()) {
            <img [src]="avatarUrl()" alt="Patient Avatar" class="h-20 w-20 rounded-3xl object-cover border-2 border-teal-200 shadow-xs" />
          } @else {
            <div class="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-500 to-teal-600 text-white shadow-xs">
              <svg class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.118a7.5 7.5 0 0115 0" />
              </svg>
            </div>
          }

          <div class="space-y-2">
            <h2 class="text-lg font-extrabold text-slate-900">{{ nameAr }}</h2>
            <div class="flex flex-wrap items-center gap-2">
              <label class="rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer">
                {{ i18n.lang() === 'ar' ? 'تغيير الصورة الشخصية' : 'Upload / Change Photo' }}
                <input type="file" accept="image/*" class="hidden" (change)="onAvatarChange($event)" />
              </label>
              @if (avatarUrl()) {
                <button
                  type="button"
                  (click)="avatarUrl.set(undefined)"
                  class="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 cursor-pointer"
                >
                  {{ i18n.lang() === 'ar' ? 'استعادة الصورة الافتراضية' : 'Use Default Avatar' }}
                </button>
              }
            </div>
          </div>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fullNameAr') }}</label>
            <input type="text" [(ngModel)]="nameAr" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fullNameEn') }}</label>
            <input type="text" [(ngModel)]="nameEn" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.phone') }}</label>
            <input type="tel" [(ngModel)]="phone" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.email') }}</label>
            <input type="email" [value]="email" disabled class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500" />
          </div>
        </div>
      </div>

      <!-- Medical History Section -->
      <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-extrabold text-slate-900">{{ i18n.t('medHistory.title') }}</h2>
            <p class="text-xs text-slate-500">
              {{ i18n.lang() === 'ar' ? 'يظهر هذا التاريخ الطبي لأي دكتور تقوم بالحجز عنده' : 'Visible to any doctor you book an appointment with' }}
            </p>
          </div>
          <label class="rounded-xl bg-sky-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-sky-700 cursor-pointer">
            + {{ i18n.t('medHistory.uploadBtn') }}
            <input type="file" accept="image/*,application/pdf" multiple class="hidden" (change)="onAddHistoryFiles($event)" />
          </label>
        </div>

        <textarea
          rows="4"
          [(ngModel)]="medicalHistoryText"
          [placeholder]="i18n.t('medHistory.placeholder')"
          class="w-full rounded-2xl border border-slate-200 p-3.5 text-sm focus:border-teal-500 focus:outline-none"
        ></textarea>

        <div class="grid gap-3 sm:grid-cols-2">
          @for (hf of historyFiles(); track hf.id) {
            <div class="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <div class="min-w-0">
                <p class="truncate text-xs font-extrabold text-slate-900">{{ hf.title }}</p>
                <p class="text-[11px] text-slate-500">{{ hf.fileName }} • {{ formatSize(hf.fileSizeBytes) }}</p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button type="button" (click)="previewFile(hf)" class="text-xs font-bold text-teal-700 hover:underline cursor-pointer">
                  {{ i18n.t('common.view') }}
                </button>
                <button type="button" (click)="removeFile(hf.id)" class="text-xs font-bold text-rose-600 hover:underline cursor-pointer">
                  {{ i18n.t('common.delete') }}
                </button>
              </div>
            </div>
          }
        </div>
      </div>
    </div>

    <app-attachment-modal [attachment]="previewAtt()" (closed)="previewAtt.set(null)" />
  `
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
