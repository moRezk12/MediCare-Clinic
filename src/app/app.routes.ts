import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES)
  },
  {
    path: 'patient',
    canActivate: [authGuard, roleGuard(['patient'])],
    loadChildren: () => import('./features/patient/patient.routes').then((m) => m.PATIENT_ROUTES)
  },
  {
    path: 'doctor',
    // MULTI-CLINIC ROLE 'clinic_doctor' COMMENTED OUT FOR SINGLE CLINIC MODE:
    // canActivate: [authGuard, roleGuard(['private_doctor', 'clinic_doctor'])],
    canActivate: [authGuard, roleGuard(['private_doctor'])],
    loadChildren: () => import('./features/doctor/doctor.routes').then((m) => m.DOCTOR_ROUTES)
  },
  {
    path: 'clinic-admin',
    // MULTI-CLINIC ROLE 'clinic_admin' COMMENTED OUT FOR SINGLE CLINIC MODE:
    // canActivate: [authGuard, roleGuard(['clinic_admin', 'private_doctor'])],
    canActivate: [authGuard, roleGuard(['private_doctor'])],
    loadChildren: () =>
      import('./features/clinic-admin/clinic-admin.routes').then((m) => m.CLINIC_ADMIN_ROUTES)
  },
  {
    path: 'reception',
    // MULTI-CLINIC ROLE 'clinic_admin' COMMENTED OUT FOR SINGLE CLINIC MODE:
    // canActivate: [authGuard, roleGuard(['receptionist', 'clinic_admin'])],
    canActivate: [authGuard, roleGuard(['receptionist'])],
    loadChildren: () =>
      import('./features/receptionist/receptionist.routes').then((m) => m.RECEPTIONIST_ROUTES)
  },
  {
    path: '',
    redirectTo: 'auth/login',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: 'auth/login'
  }
];
