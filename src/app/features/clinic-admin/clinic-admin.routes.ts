import { Routes } from '@angular/router';
import { ClinicManagementComponent } from './clinic-management/clinic-management.component';

export const CLINIC_ADMIN_ROUTES: Routes = [
  { path: 'manage', component: ClinicManagementComponent },
  { path: '', redirectTo: 'manage', pathMatch: 'full' }
];
