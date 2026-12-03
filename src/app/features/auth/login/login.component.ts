import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { UserAccount } from '../../../core/models';
import {
  AuthService,
  ClinicService,
  I18nService,
  ToastService
} from '../../../core/services';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="min-h-[calc(100vh-65px)] bg-gradient-to-br from-slate-50 via-teal-50/40 to-sky-50/60 py-8 px-4 sm:px-6">
      <div class="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <!-- Left Hero & Quick Demo Switcher -->
        <div class="lg:col-span-6 space-y-6">
          <div class="rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-7 sm:p-8 text-white shadow-xl">
            <span class="inline-flex items-center gap-2 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-300 ring-1 ring-teal-400/30">
              ● MediCare Clinic System v1.0
            </span>
            <h1 class="mt-4 text-2xl sm:text-3xl font-extrabold leading-tight">
              {{ i18n.t('auth.welcomeTitle') }}
            </h1>
            <p class="mt-3 text-sm leading-relaxed text-slate-300">
              {{ i18n.t('auth.welcomeSub') }}
            </p>

            <div class="mt-6 grid grid-cols-2 gap-3 text-xs">
              <div class="rounded-2xl bg-white/10 p-3.5">
                <p class="font-extrabold text-teal-300">{{ i18n.t('mode.private') }}</p>
                <p class="mt-1 text-slate-300">
                  {{ i18n.lang() === 'ar' ? 'عيادة مستقلة بمواعيد وروشتات كاملة' : 'Independent doctor practice & schedule' }}
                </p>
              </div>
              <div class="rounded-2xl bg-white/10 p-3.5">
                <p class="font-extrabold text-sky-300">{{ i18n.t('mode.group') }}</p>
                <p class="mt-1 text-slate-300">
                  {{ i18n.lang() === 'ar' ? 'مركز بعدة أطباء وطاقم استقبال بصلاحيات' : 'Multi-doctor center with receptionist RBAC' }}
                </p>
              </div>
            </div>
          </div>

          <!-- Quick Demo Accounts -->
          <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div>
              <h2 class="text-sm font-extrabold text-slate-900">{{ i18n.t('auth.quickDemoTitle') }}</h2>
              <p class="text-xs text-slate-500 mt-0.5">{{ i18n.t('auth.quickDemoHint') }}</p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              @for (acc of demoAccounts(); track acc.id) {
                <button
                  type="button"
                  (click)="quickSignIn(acc)"
                  class="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-start transition hover:border-teal-400 hover:bg-teal-50/60 cursor-pointer"
                >
                  <div class="min-w-0">
                    <span class="inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold mb-1" [class]="rolePillClass(acc.role)">
                      {{ i18n.t('role.' + acc.role) }}
                    </span>
                    <p class="truncate text-xs font-extrabold text-slate-900">{{ i18n.pick(acc.name) }}</p>
                    <p class="truncate text-[11px] text-slate-500">{{ acc.email }}</p>
                  </div>
                  <span class="text-teal-600 font-extrabold text-xs shrink-0">→</span>
                </button>
              }
            </div>
          </div>
        </div>

        <!-- Right Auth Card (Login / Register) -->
        <div class="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-lg">
          <div class="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5 mb-6">
            <button
              type="button"
              (click)="mode.set('login')"
              class="rounded-xl py-2.5 text-xs font-extrabold transition cursor-pointer"
              [class.bg-white]="mode() === 'login'"
              [class.text-teal-700]="mode() === 'login'"
              [class.shadow-xs]="mode() === 'login'"
            >
              {{ i18n.t('auth.loginTab') }}
            </button>
            <button
              type="button"
              (click)="mode.set('register')"
              class="rounded-xl py-2.5 text-xs font-extrabold transition cursor-pointer"
              [class.bg-white]="mode() === 'register'"
              [class.text-teal-700]="mode() === 'register'"
              [class.shadow-xs]="mode() === 'register'"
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
                  placeholder="patient@clinic.com"
                  class="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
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
                  class="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <button
                type="submit"
                class="w-full rounded-2xl bg-teal-600 py-3.5 text-sm font-extrabold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700 cursor-pointer"
              >
                {{ i18n.t('auth.signInBtn') }}
              </button>

              <p class="text-center text-xs text-slate-400">
                {{ i18n.lang() === 'ar'
                  ? 'كلمة المرور الافتراضية لجميع الحسابات التجريبية: 123456'
                  : 'Default password for all demo accounts: 123456' }}
              </p>
            </form>
          }

          @if (mode() === 'register') {
            <form (ngSubmit)="submitRegister()" class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-2">{{ i18n.t('auth.accountType') }}</label>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    (click)="regForm.accountType = 'patient'"
                    class="rounded-2xl border p-3 text-xs font-extrabold transition cursor-pointer"
                    [class.border-teal-600]="regForm.accountType === 'patient'"
                    [class.bg-teal-50]="regForm.accountType === 'patient'"
                    [class.text-teal-800]="regForm.accountType === 'patient'"
                  >
                    🧑 {{ i18n.t('auth.typePatient') }}
                  </button>
                  <button
                    type="button"
                    (click)="regForm.accountType = 'private_doctor'"
                    class="rounded-2xl border p-3 text-xs font-extrabold transition cursor-pointer"
                    [class.border-teal-600]="regForm.accountType === 'private_doctor'"
                    [class.bg-teal-50]="regForm.accountType === 'private_doctor'"
                    [class.text-teal-800]="regForm.accountType === 'private_doctor'"
                  >
                    🩺 {{ i18n.t('auth.typePrivateDoc') }}
                  </button>
                  <button
                    type="button"
                    (click)="regForm.accountType = 'group_clinic'"
                    class="rounded-2xl border p-3 text-xs font-extrabold transition cursor-pointer"
                    [class.border-teal-600]="regForm.accountType === 'group_clinic'"
                    [class.bg-teal-50]="regForm.accountType === 'group_clinic'"
                    [class.text-teal-800]="regForm.accountType === 'group_clinic'"
                  >
                    🏥 {{ i18n.t('auth.typeGroupClinic') }}
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fullNameAr') }}</label>
                  <input
                    type="text"
                    name="nameAr"
                    [(ngModel)]="regForm.nameAr"
                    required
                    class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fullNameEn') }}</label>
                  <input
                    type="text"
                    name="nameEn"
                    [(ngModel)]="regForm.nameEn"
                    class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.email') }}</label>
                  <input
                    type="email"
                    name="regEmail"
                    [(ngModel)]="regForm.email"
                    required
                    class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.phone') }}</label>
                  <input
                    type="tel"
                    name="regPhone"
                    [(ngModel)]="regForm.phone"
                    required
                    class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              @if (regForm.accountType !== 'patient') {
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-200">
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.clinicNameAr') }}</label>
                    <input
                      type="text"
                      name="clinicNameAr"
                      [(ngModel)]="regForm.clinicNameAr"
                      required
                      class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.clinicNameEn') }}</label>
                    <input
                      type="text"
                      name="clinicNameEn"
                      [(ngModel)]="regForm.clinicNameEn"
                      class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none"
                    />
                  </div>
                  @if (regForm.accountType === 'private_doctor') {
                    <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.specialty') }}</label>
                      <select
                        name="specialtyId"
                        [(ngModel)]="regForm.specialtyId"
                        class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none"
                      >
                        @for (sp of clinicService.specialties(); track sp.id) {
                          <option [value]="sp.id">{{ i18n.pick(sp.name) }}</option>
                        }
                      </select>
                    </div>
                    <div>
                      <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fee') }}</label>
                      <input
                        type="number"
                        name="fee"
                        [(ngModel)]="regForm.consultationFee"
                        class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none"
                      />
                    </div>
                  }
                </div>
              }

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.password') }}</label>
                <input
                  type="password"
                  name="regPassword"
                  [(ngModel)]="regForm.password"
                  required
                  class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <button
                type="submit"
                class="w-full rounded-2xl bg-slate-900 py-3.5 text-sm font-extrabold text-white transition hover:bg-teal-700 cursor-pointer"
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
  readonly i18n = inject(I18nService);
  readonly clinicService = inject(ClinicService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly mode = signal<'login' | 'register'>('login');
  readonly demoAccounts = computed(() => this.auth.getDemoAccounts());

  loginForm = {
    emailOrPhone: 'patient@clinic.com',
    password: '123456'
  };

  regForm = {
    accountType: 'patient' as 'patient' | 'private_doctor' | 'group_clinic',
    nameAr: '',
    nameEn: '',
    email: '',
    phone: '',
    password: '',
    clinicNameAr: '',
    clinicNameEn: '',
    specialtyId: 'spec_cardio',
    consultationFee: 350
  };

  rolePillClass(role: string): string {
    switch (role) {
      case 'patient':
        return 'bg-sky-100 text-sky-800';
      case 'private_doctor':
        return 'bg-teal-100 text-teal-800';
      case 'clinic_doctor':
        return 'bg-emerald-100 text-emerald-800';
      case 'clinic_admin':
        return 'bg-indigo-100 text-indigo-800';
      case 'receptionist':
        return 'bg-amber-100 text-amber-800';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  }

  async quickSignIn(user: UserAccount): Promise<void> {
    await this.auth.quickLogin(user.id);
    this.router.navigateByUrl(this.auth.getDefaultRouteForCurrentUser());
  }

  async submitLogin(): Promise<void> {
    try {
      await this.auth.login(this.loginForm);
      this.router.navigateByUrl(this.auth.getDefaultRouteForCurrentUser());
    } catch {
      this.toast.error(this.i18n.t('auth.invalidCreds'));
    }
  }

  async submitRegister(): Promise<void> {
    try {
      await this.auth.register(this.regForm);
      this.toast.success(
        this.i18n.lang() === 'ar' ? 'تم إنشاء الحساب بنجاح' : 'Account created successfully'
      );
      this.router.navigateByUrl(this.auth.getDefaultRouteForCurrentUser());
    } catch {
      this.toast.error(
        this.i18n.lang() === 'ar'
          ? 'البريد أو الهاتف مسجل بالفعل'
          : 'Email or phone already registered'
      );
    }
  }
}
