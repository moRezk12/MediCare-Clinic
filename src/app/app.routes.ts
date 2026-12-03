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
    canActivate: [authGuard, roleGuard(['private_doctor', 'clinic_doctor'])],
    loadChildren: () => import('./features/doctor/doctor.routes').then((m) => m.DOCTOR_ROUTES)
  },
  {
    path: 'clinic-admin',
    canActivate: [authGuard, roleGuard(['clinic_admin', 'private_doctor'])],
    loadChildren: () =>
      import('./features/clinic-admin/clinic-admin.routes').then((m) => m.CLINIC_ADMIN_ROUTES)
  },
  {
    path: 'reception',
    canActivate: [authGuard, roleGuard(['receptionist', 'clinic_admin'])],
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
