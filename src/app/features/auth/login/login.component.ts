import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MedicalHistoryFile, RegisterPayload, UserRole } from '../../../core/models';
import {
  AuthService,
  ClinicService,
  I18nService,
  ToastService
} from '../../../core/services';
import { formatBytes, readFileAsDataUrl } from '../../../core/utils/file-reader.util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  private readonly clinicService = inject(ClinicService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly mode = signal<'login' | 'register'>('login');
  readonly specialties = this.clinicService.specialties;
  readonly demoAccounts = computed(() => this.auth.getDemoAccounts());

  readonly registerAvatarUrl = signal<string | undefined>(undefined);
  readonly historyFiles = signal<MedicalHistoryFile[]>([]);

  loginForm = {
    emailOrPhone: 'patient@clinic.com',
    password: '123456'
  };

  registerForm: RegisterPayload = {
    accountType: 'patient',
    nameAr: '',
    nameEn: '',
    email: '',
    phone: '',
    password: '',
    medicalHistoryText: '',
    clinicNameAr: '',
    clinicNameEn: '',
    specialtyId: 'spec_cardio',
    cityAr: 'القاهرة',
    cityEn: 'Cairo',
    consultationFee: 350
  };

  async onAvatarSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const url = await readFileAsDataUrl(file);
    this.registerAvatarUrl.set(url);
    input.value = '';
  }

  async onHistoryFilesSelected(event: Event): Promise<void> {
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

  removeHistoryFile(id: string): void {
    this.historyFiles.update((list) => list.filter((f) => f.id !== id));
  }

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  async submitLogin(): Promise<void> {
    try {
      await this.auth.login(this.loginForm);
      this.toast.success(this.i18n.lang() === 'ar' ? 'تم تسجيل الدخول بنجاح' : 'Signed in successfully');
      this.router.navigateByUrl(this.auth.getDefaultRouteForCurrentUser());
    } catch {
      this.toast.error(this.i18n.t('auth.invalidCreds'));
    }
  }

  async quickSignIn(userId: string): Promise<void> {
    await this.auth.quickLogin(userId);
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم الدخول بالحساب التجريبي' : 'Signed in with demo account');
    this.router.navigateByUrl(this.auth.getDefaultRouteForCurrentUser());
  }

  async submitRegister(): Promise<void> {
    try {
      await this.auth.register({
        ...this.registerForm,
        avatarUrl: this.registerAvatarUrl(),
        medicalHistoryFiles: this.historyFiles()
      });
      this.toast.success(this.i18n.lang() === 'ar' ? 'تم إنشاء الحساب بنجاح' : 'Account created!');
      this.router.navigateByUrl(this.auth.getDefaultRouteForCurrentUser());
    } catch (err) {
      const msg =
        err instanceof Error && err.message === 'ACCOUNT_EXISTS'
          ? this.i18n.lang() === 'ar'
            ? 'البريد الإلكتروني أو الهاتف مسجل بالفعل'
            : 'Email or phone already exists'
          : this.i18n.t('auth.invalidCreds');
      this.toast.error(msg);
    }
  }

  roleBadgeClass(role: UserRole): string {
    switch (role) {
      case 'patient':
        return 'bg-sky-100 text-sky-800';
      case 'private_doctor':
        return 'bg-teal-100 text-teal-800';
      case 'clinic_doctor':
        return 'bg-indigo-100 text-indigo-800';
      case 'clinic_admin':
        return 'bg-purple-100 text-purple-800';
      case 'receptionist':
        return 'bg-amber-100 text-amber-800';
    }
  }
}
