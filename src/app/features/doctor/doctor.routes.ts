import { Routes } from '@angular/router';
import { DoctorAppointmentsComponent } from './doctor-appointments/doctor-appointments.component';
import { DoctorFinancesComponent } from './doctor-finances/doctor-finances.component';
import { DoctorProfileComponent } from './doctor-profile/doctor-profile.component';
import { DoctorScheduleComponent } from './doctor-schedule/doctor-schedule.component';

export const DOCTOR_ROUTES: Routes = [
  { path: 'appointments', component: DoctorAppointmentsComponent },
  { path: 'finances', component: DoctorFinancesComponent },
  { path: 'schedule', component: DoctorScheduleComponent },
  { path: 'profile', component: DoctorProfileComponent },
  { path: '', redirectTo: 'appointments', pathMatch: 'full' }
];
