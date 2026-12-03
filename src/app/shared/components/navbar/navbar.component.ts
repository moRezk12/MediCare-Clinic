import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import {
  AuthService,
  ClinicService,
  I18nService,
  MockDatabaseService,
  ThemeService,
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
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  readonly theme = inject(ThemeService);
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
