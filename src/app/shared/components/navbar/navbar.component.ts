import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import {
  AuthService,
  ClinicService,
  I18nService,
  MockDatabaseService,
  ToastService
} from '../../../core/services';

interface NavItem {
  labelKey: string;
  route: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md no-print">
      <div class="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 py-2.5 sm:px-6 sm:py-3">
        <!-- Brand -->
        <a
          [routerLink]="auth.isAuthenticated() ? auth.getDefaultRouteForCurrentUser() : '/auth/login'"
          (click)="mobileMenuOpen.set(false)"
          class="flex items-center gap-2.5 min-w-0 shrink-0"
        >
          <div class="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm shadow-teal-500/20">
            <svg class="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </div>
          <div class="min-w-0">
            <span class="block truncate text-sm sm:text-base font-extrabold tracking-tight text-slate-900">
              {{ i18n.t('app.name') }}
            </span>
            @if (currentUser(); as user) {
              <span class="inline-flex items-center rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-teal-700">
                {{ i18n.t('role.' + user.role) }}
              </span>
            }
          </div>
        </a>

        <!-- Desktop Navigation Links (lg+) -->
        @if (navItems().length) {
          <nav class="hidden lg:flex items-center gap-1">
            @for (item of navItems(); track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="bg-teal-50 text-teal-700 font-bold"
                class="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {{ i18n.t(item.labelKey) }}
              </a>
            }
          </nav>
        }

        <!-- Right Actions -->
        <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <!-- Language Toggle -->
          <button
            type="button"
            (click)="i18n.toggle()"
            class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-xs transition hover:border-teal-300 hover:bg-teal-50/50 cursor-pointer"
          >
            <svg class="h-4 w-4 text-teal-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
            </svg>
            <span>{{ i18n.lang() === 'ar' ? 'EN' : 'عربي' }}</span>
          </button>

          <!-- Reset Demo (Desktop/Tablet) -->
          <button
            type="button"
            (click)="resetDemo()"
            [title]="i18n.t('common.resetDemo')"
            class="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 cursor-pointer"
          >
            <svg class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span class="hidden xl:inline">{{ i18n.t('common.resetDemo') }}</span>
          </button>

          @if (currentUser(); as user) {
            <!-- Desktop User Badge & Logout -->
            <div class="hidden lg:flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
              @if (avatarUrl(); as img) {
                <img [src]="img" alt="Avatar" class="h-7 w-7 rounded-full object-cover border border-slate-200" />
              } @else {
                <span class="flex h-7 w-7 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                  {{ i18n.pick(user.name).slice(0, 1) }}
                </span>
              }
              <span class="max-w-[120px] truncate text-xs font-semibold text-slate-800">
                {{ i18n.pick(user.name) }}
              </span>
            </div>

            <button
              type="button"
              (click)="logout()"
              class="hidden lg:inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
            >
              {{ i18n.t('common.logout') }}
            </button>

            <!-- Mobile / Tablet Hamburger Button -->
            <button
              type="button"
              (click)="mobileMenuOpen.set(!mobileMenuOpen())"
              [attr.aria-expanded]="mobileMenuOpen()"
              aria-label="Toggle Menu"
              class="inline-flex lg:hidden items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              @if (mobileMenuOpen()) {
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              } @else {
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              }
            </button>
          }
        </div>
      </div>

      <!-- Mobile & Tablet Responsive Drawer -->
      @if (mobileMenuOpen() && currentUser(); as user) {
        <div class="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4 shadow-lg">
          <!-- User Info Card -->
          <div class="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3 border border-slate-200/80">
            <div class="flex items-center gap-3 min-w-0">
              @if (avatarUrl(); as img) {
                <img [src]="img" alt="Avatar" class="h-10 w-10 shrink-0 rounded-full object-cover border border-slate-200" />
              } @else {
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-extrabold text-white">
                  {{ i18n.pick(user.name).slice(0, 1) }}
                </span>
              }
              <div class="min-w-0">
                <p class="truncate text-sm font-extrabold text-slate-900">{{ i18n.pick(user.name) }}</p>
                <p class="text-[11px] font-semibold text-teal-700">{{ i18n.t('role.' + user.role) }}</p>
              </div>
            </div>
          </div>

          <!-- Vertical Navigation Links -->
          <nav class="flex flex-col gap-1">
            @for (item of navItems(); track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="bg-teal-50 text-teal-700 font-extrabold border-teal-200"
                (click)="mobileMenuOpen.set(false)"
                class="rounded-xl border border-transparent px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {{ i18n.t(item.labelKey) }}
              </a>
            }
          </nav>

          <!-- Mobile Actions -->
          <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              (click)="resetDemo(); mobileMenuOpen.set(false)"
              class="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <svg class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>{{ i18n.t('common.resetDemo') }}</span>
            </button>
            <button
              type="button"
              (click)="logout()"
              class="rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 cursor-pointer"
            >
              {{ i18n.t('common.logout') }}
            </button>
          </div>
        </div>
      }
    </header>
  `
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  private readonly clinicService = inject(ClinicService);
  private readonly db = inject(MockDatabaseService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly mobileMenuOpen = signal(false);
  readonly currentUser = this.auth.currentUser;

  readonly avatarUrl = computed(() => {
    const user = this.currentUser();
    if (!user) return undefined;
    if (user.avatarUrl) return user.avatarUrl;
    if (user.doctorId) {
      return this.clinicService.getDoctorById(user.doctorId)?.avatarUrl;
    }
    return undefined;
  });

  readonly navItems = computed<NavItem[]>(() => {
    const user = this.currentUser();
    if (!user) return [];

    switch (user.role) {
      case 'patient':
        return [
          { labelKey: 'nav.explore', route: '/patient/explore' },
          { labelKey: 'nav.myAppointments', route: '/patient/appointments' },
          { labelKey: 'nav.myRecords', route: '/patient/records' },
          { labelKey: 'nav.myProfile', route: '/patient/profile' }
        ];
      case 'private_doctor':
        return [
          { labelKey: 'nav.docAppointments', route: '/doctor/appointments' },
          { labelKey: 'nav.docFinances', route: '/doctor/finances' },
          { labelKey: 'nav.docSchedule', route: '/doctor/schedule' },
          { labelKey: 'nav.docProfile', route: '/doctor/profile' },
          { labelKey: 'nav.clinicManage', route: '/clinic-admin/manage' }
        ];
      /* MULTI-CLINIC ROLES COMMENTED OUT FOR SINGLE CLINIC MODE:
      case 'clinic_doctor':
        return [
          { labelKey: 'nav.docAppointments', route: '/doctor/appointments' },
          { labelKey: 'nav.docSchedule', route: '/doctor/schedule' },
          { labelKey: 'nav.docProfile', route: '/doctor/profile' }
        ];
      case 'clinic_admin':
        return [
          { labelKey: 'nav.clinicManage', route: '/clinic-admin/manage' },
          { labelKey: 'nav.receptionDesk', route: '/reception/desk' }
        ];
      */
      case 'receptionist':
        return [{ labelKey: 'nav.receptionDesk', route: '/reception/desk' }];
      default:
        return [];
    }
  });

  async logout(): Promise<void> {
    this.mobileMenuOpen.set(false);
    await this.auth.logout();
    this.router.navigateByUrl('/auth/login');
  }

  resetDemo(): void {
    this.db.resetDemo();
    this.toast.success(
      this.i18n.lang() === 'ar'
        ? 'تمت إعادة ضبط البيانات التجريبية بنجاح'
        : 'Demo data has been reset'
    );
  }
}
