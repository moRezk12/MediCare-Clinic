import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MedicalHistoryFile, RegisterPayload, UserRole } from '../../core/models';
import {
  AuthService,
  ClinicService,
  I18nService,
  ToastService
} from '../../core/services';
import { formatBytes, readFileAsDataUrl } from '../../core/utils/file-reader.util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="min-h-[calc(100vh-65px)] bg-gradient-to-br from-slate-50 via-teal-50/40 to-sky-50 py-8 px-4 sm:px-6">
      <div class="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 items-start">
        <!-- Left Hero & Quick Demo Switcher -->
        <div class="lg:col-span-6 space-y-6">
          <div class="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 p-7 sm:p-9 text-white shadow-xl">
            <span class="inline-flex items-center gap-2 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-200 ring-1 ring-teal-400/30 mb-4">
              {{ i18n.t('app.name') }}
            </span>
            <h1 class="text-2xl sm:text-3xl font-extrabold leading-tight">
              {{ i18n.t('auth.welcomeTitle') }}
            </h1>
            <p class="mt-3 text-sm leading-relaxed text-slate-300">
              {{ i18n.t('auth.welcomeSub') }}
            </p>

            <div class="mt-6 grid grid-cols-3 gap-3 text-center">
              <div class="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p class="text-lg font-extrabold text-teal-300">2</p>
                <p class="text-[11px] text-slate-200">{{ i18n.t('mode.private') }}</p>
              </div>
              <div class="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p class="text-lg font-extrabold text-sky-300">3+</p>
                <p class="text-[11px] text-slate-200">{{ i18n.t('mode.group') }}</p>
              </div>
              <div class="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p class="text-lg font-extrabold text-amber-300">RBAC</p>
                <p class="text-[11px] text-slate-200">{{ i18n.t('role.receptionist') }}</p>
              </div>
            </div>
          </div>

          <!-- Quick Demo Accounts -->
          <div class="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
            <div class="mb-4">
              <h2 class="text-base font-extrabold text-slate-900">
                {{ i18n.t('auth.quickDemoTitle') }}
              </h2>
              <p class="text-xs text-slate-500 mt-0.5">{{ i18n.t('auth.quickDemoHint') }}</p>
            </div>

            <div class="grid gap-2.5 sm:grid-cols-2">
              @for (acc of demoAccounts(); track acc.id) {
                <button
                  type="button"
                  (click)="quickSignIn(acc.id)"
                  class="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3 text-start transition hover:border-teal-400 hover:bg-teal-50/40 cursor-pointer group"
                >
                  <div class="min-w-0">
                    <span
                      class="inline-block rounded-md px-2 py-0.5 text-[10px] font-bold mb-1"
                      [class]="roleBadgeClass(acc.role)"
                    >
                      {{ i18n.t('role.' + acc.role) }}
                    </span>
                    <p class="truncate text-sm font-bold text-slate-900 group-hover:text-teal-800">
                      {{ i18n.pick(acc.name) }}
                    </p>
                    <p class="truncate text-[11px] text-slate-500">{{ acc.email }}</p>
                  </div>
                  <span class="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 group-hover:bg-teal-600 group-hover:text-white transition">
                    {{ i18n.lang() === 'ar' ? 'دخول' : 'Go' }}
                  </span>
                </button>
              }
            </div>
          </div>
        </div>

        <!-- Right Login / Register Card -->
        <div class="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-lg">
          <!-- Tabs -->
          <div class="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5 mb-6">
            <button
              type="button"
              (click)="mode.set('login')"
              class="rounded-xl py-2.5 text-sm font-bold transition cursor-pointer"
              [class]="mode() === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'"
            >
              {{ i18n.t('auth.loginTab') }}
            </button>
            <button
              type="button"
              (click)="mode.set('register')"
              class="rounded-xl py-2.5 text-sm font-bold transition cursor-pointer"
              [class]="mode() === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'"
            >
              {{ i18n.t('auth.registerTab') }}
            </button>
          </div>

          @if (mode() === 'login') {
            <form (ngSubmit)="submitLogin()" class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1.5">
                  {{ i18n.t('auth.emailOrPhone') }}
                </label>
                <input
                  type="text"
                  name="emailOrPhone"
                  [(ngModel)]="loginForm.emailOrPhone"
                  required
                  placeholder="patient@clinic.com / 01012345678"
                  class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1.5">
                  {{ i18n.t('auth.password') }}
                </label>
                <input
                  type="password"
                  name="password"
                  [(ngModel)]="loginForm.password"
                  required
                  placeholder="123456"
                  class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div class="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 border border-slate-200/70">
                {{ i18n.lang() === 'ar' ? 'كلمة المرور الافتراضية لجميع الحسابات التجريبية:' : 'Default demo password for all accounts:' }}
                <strong class="text-slate-800">123456</strong>
              </div>

              <button
                type="submit"
                class="w-full rounded-xl bg-teal-600 py-3 text-sm font-extrabold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700 cursor-pointer"
              >
                {{ i18n.t('auth.signInBtn') }}
              </button>
            </form>
          } @else {
            <form (ngSubmit)="submitRegister()" class="space-y-4">
              <!-- Account Type Selector -->
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-2">
                  {{ i18n.t('auth.accountType') }}
                </label>
                <div class="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    (click)="registerForm.accountType = 'patient'"
                    class="rounded-xl border p-2.5 text-center text-xs font-bold transition cursor-pointer"
                    [class]="registerForm.accountType === 'patient' ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600'"
                  >
                    {{ i18n.t('auth.typePatient') }}
                  </button>
                  <button
                    type="button"
                    (click)="registerForm.accountType = 'private_doctor'"
                    class="rounded-xl border p-2.5 text-center text-xs font-bold transition cursor-pointer"
                    [class]="registerForm.accountType === 'private_doctor' ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600'"
                  >
                    {{ i18n.t('auth.typePrivateDoc') }}
                  </button>
                  <button
                    type="button"
                    (click)="registerForm.accountType = 'group_clinic'"
                    class="rounded-xl border p-2.5 text-center text-xs font-bold transition cursor-pointer"
                    [class]="registerForm.accountType === 'group_clinic' ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600'"
                  >
                    {{ i18n.t('auth.typeGroupClinic') }}
                  </button>
                </div>
              </div>

              <!-- Optional Profile Avatar -->
              <div class="flex items-center gap-4 rounded-2xl bg-slate-50 p-3 border border-slate-200/80">
                @if (registerAvatarUrl()) {
                  <img [src]="registerAvatarUrl()" alt="Avatar" class="h-14 w-14 rounded-2xl object-cover border border-slate-200" />
                } @else {
                  <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 font-extrabold text-sm">
                    <svg class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.118a7.5 7.5 0 0115 0" />
                    </svg>
                  </div>
                }
                <div class="flex-1">
                  <p class="text-xs font-bold text-slate-800">
                    {{ i18n.lang() === 'ar' ? 'الصورة الشخصية (اختياري)' : 'Profile Photo (Optional)' }}
                  </p>
                  <div class="mt-1.5 flex items-center gap-2">
                    <label class="rounded-lg bg-white border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer">
                      {{ i18n.lang() === 'ar' ? 'رفع صورة' : 'Upload Photo' }}
                      <input type="file" accept="image/*" class="hidden" (change)="onAvatarSelected($event)" />
                    </label>
                    @if (registerAvatarUrl()) {
                      <button type="button" (click)="registerAvatarUrl.set(undefined)" class="text-xs font-bold text-rose-600 cursor-pointer">
                        {{ i18n.t('common.delete') }}
                      </button>
                    }
                  </div>
                </div>
              </div>

              <div class="grid sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">
                    {{ i18n.t('auth.fullNameAr') }}
                  </label>
                  <input
                    type="text"
                    name="nameAr"
                    [(ngModel)]="registerForm.nameAr"
                    required
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">
                    {{ i18n.t('auth.fullNameEn') }}
                  </label>
                  <input
                    type="text"
                    name="nameEn"
                    [(ngModel)]="registerForm.nameEn"
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div class="grid sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">
                    {{ i18n.t('auth.email') }}
                  </label>
                  <input
                    type="email"
                    name="email"
                    [(ngModel)]="registerForm.email"
                    required
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">
                    {{ i18n.t('auth.phone') }}
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    [(ngModel)]="registerForm.phone"
                    required
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <!-- Patient Medical History during Registration -->
              @if (registerForm.accountType === 'patient') {
                <div class="rounded-2xl bg-sky-50/60 border border-sky-200/80 p-4 space-y-3">
                  <div>
                    <label class="block text-xs font-extrabold text-sky-950 mb-1">
                      {{ i18n.t('medHistory.title') }}
                    </label>
                    <textarea
                      rows="2"
                      name="medicalHistoryText"
                      [(ngModel)]="registerForm.medicalHistoryText"
                      [placeholder]="i18n.t('medHistory.placeholder')"
                      class="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs focus:border-teal-500 focus:outline-none"
                    ></textarea>
                  </div>

                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-[11px] font-semibold text-sky-900">
                      {{ i18n.t('medHistory.uploadHint') }}
                    </span>
                    <label class="rounded-xl bg-white border border-sky-300 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-50 cursor-pointer">
                      + {{ i18n.t('medHistory.uploadBtn') }}
                      <input type="file" accept="image/*,application/pdf" multiple class="hidden" (change)="onHistoryFilesSelected($event)" />
                    </label>
                  </div>

                  @if (historyFiles().length) {
                    <div class="space-y-1.5">
                      @for (hf of historyFiles(); track hf.id) {
                        <div class="flex items-center justify-between rounded-xl bg-white px-3 py-1.5 text-xs border border-slate-200">
                          <span class="truncate font-semibold text-slate-700">📄 {{ hf.fileName }} ({{ formatSize(hf.fileSizeBytes) }})</span>
                          <button type="button" (click)="removeHistoryFile(hf.id)" class="text-rose-600 font-bold cursor-pointer">✕</button>
                        </div>
                      }
                    </div>
                  }
                </div>
              }

              @if (registerForm.accountType !== 'patient') {
                <div class="grid sm:grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-200/80">
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">
                      {{ i18n.t('auth.clinicNameAr') }}
                    </label>
                    <input
                      type="text"
                      name="clinicNameAr"
                      [(ngModel)]="registerForm.clinicNameAr"
                      required
                      class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">
                      {{ i18n.t('auth.clinicNameEn') }}
                    </label>
                    <input
                      type="text"
                      name="clinicNameEn"
                      [(ngModel)]="registerForm.clinicNameEn"
                      class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">
                      {{ i18n.t('auth.specialty') }}
                    </label>
                    <select
                      name="specialtyId"
                      [(ngModel)]="registerForm.specialtyId"
                      class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                    >
                      @for (sp of specialties(); track sp.id) {
                        <option [value]="sp.id">{{ i18n.pick(sp.name) }}</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">
                      {{ i18n.t('auth.cityAr') }}
                    </label>
                    <input
                      type="text"
                      name="cityAr"
                      [(ngModel)]="registerForm.cityAr"
                      class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  @if (registerForm.accountType === 'private_doctor') {
                    <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1">
                        {{ i18n.t('auth.fee') }} ({{ i18n.t('common.currency') }})
                      </label>
                      <input
                        type="number"
                        name="fee"
                        [(ngModel)]="registerForm.consultationFee"
                        min="50"
                        class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                  }
                </div>
              }

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">
                  {{ i18n.t('auth.password') }}
                </label>
                <input
                  type="password"
                  name="regPassword"
                  [(ngModel)]="registerForm.password"
                  required
                  minlength="4"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                class="w-full rounded-xl bg-slate-900 py-3 text-sm font-extrabold text-white transition hover:bg-slate-800 cursor-pointer"
              >
                {{ i18n.t('auth.registerBtn') }}
              </button>
            </form>
          }
        </div>
      </div>
    </div>
  `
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
