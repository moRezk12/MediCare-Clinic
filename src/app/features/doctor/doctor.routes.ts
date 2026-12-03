import { Routes } from '@angular/router';
import { DoctorAppointmentsComponent } from './doctor-appointments.component';
import { DoctorProfileComponent } from './doctor-profile.component';
import { DoctorScheduleComponent } from './doctor-schedule.component';

export const DOCTOR_ROUTES: Routes = [
  { path: 'appointments', component: DoctorAppointmentsComponent },
  { path: 'schedule', component: DoctorScheduleComponent },
  { path: 'profile', component: DoctorProfileComponent },
  { path: '', redirectTo: 'appointments', pathMatch: 'full' }
];
