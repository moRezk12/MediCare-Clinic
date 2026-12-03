import { Component, computed, inject } from '@angular/core';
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
    <header class="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md no-print">
      <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <!-- Brand -->
        <div class="flex items-center gap-3">
          <a
            [routerLink]="auth.isAuthenticated() ? auth.getDefaultRouteForCurrentUser() : '/auth/login'"
            class="flex items-center gap-2.5 group"
          >
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm shadow-teal-500/20">
              <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            </div>
            <div>
              <span class="block text-base font-extrabold tracking-tight text-slate-900">
                {{ i18n.t('app.name') }}
              </span>
              @if (currentUser(); as user) {
                <span class="inline-flex items-center rounded-md bg-teal-50 px-1.5 py-0.5 text-[11px] font-semibold text-teal-700">
                  {{ i18n.t('role.' + user.role) }}
                </span>
              }
            </div>
          </a>
        </div>

        <!-- Navigation Links -->
        @if (navItems().length) {
          <nav class="hidden md:flex items-center gap-1.5">
            @for (item of navItems(); track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="bg-teal-50 text-teal-700 font-bold"
                class="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {{ i18n.t(item.labelKey) }}
              </a>
            }
          </nav>
        }

        <!-- Actions -->
        <div class="flex items-center gap-2">
          <!-- Language Toggle -->
          <button
            type="button"
            (click)="i18n.toggle()"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs transition hover:border-teal-300 hover:bg-teal-50/50 cursor-pointer"
          >
            <svg class="h-4 w-4 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
            </svg>
            {{ i18n.lang() === 'ar' ? 'EN' : 'عربي' }}
          </button>

          <!-- Reset Demo -->
          <button
            type="button"
            (click)="resetDemo()"
            [title]="i18n.t('common.resetDemo')"
            class="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 cursor-pointer"
          >
            <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span class="hidden lg:inline">{{ i18n.t('common.resetDemo') }}</span>
          </button>

          @if (currentUser(); as user) {
            <div class="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
              @if (avatarUrl(); as img) {
                <img [src]="img" alt="Avatar" class="h-7 w-7 rounded-full object-cover border border-slate-200" />
              } @else {
                <span class="flex h-7 w-7 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                  {{ i18n.pick(user.name).slice(0, 1) }}
                </span>
              }
              <span class="max-w-[130px] truncate text-xs font-semibold text-slate-800">
                {{ i18n.pick(user.name) }}
              </span>
            </div>

            <button
              type="button"
              (click)="logout()"
              class="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
            >
              {{ i18n.t('common.logout') }}
            </button>
          }
        </div>
      </div>

      <!-- Mobile Nav -->
      @if (navItems().length) {
        <nav class="flex md:hidden items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2">
          @for (item of navItems(); track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="bg-teal-50 text-teal-700 font-bold"
              class="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600"
            >
              {{ i18n.t(item.labelKey) }}
            </a>
          }
        </nav>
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
          { labelKey: 'nav.docSchedule', route: '/doctor/schedule' },
          { labelKey: 'nav.docProfile', route: '/doctor/profile' },
          { labelKey: 'nav.clinicManage', route: '/clinic-admin/manage' }
        ];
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
      case 'receptionist':
        return [{ labelKey: 'nav.receptionDesk', route: '/reception/desk' }];
      default:
        return [];
    }
  });

  async logout(): Promise<void> {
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
