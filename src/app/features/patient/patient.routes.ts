import { Routes } from '@angular/router';
import { ExploreClinicsComponent } from './explore-clinics/explore-clinics.component';
import { PatientAppointmentsComponent } from './patient-appointments/patient-appointments.component';
import { PatientProfileComponent } from './patient-profile/patient-profile.component';
import { PatientRecordsComponent } from './patient-records/patient-records.component';

export const PATIENT_ROUTES: Routes = [
  { path: 'explore', component: ExploreClinicsComponent },
  { path: 'appointments', component: PatientAppointmentsComponent },
  { path: 'records', component: PatientRecordsComponent },
  { path: 'profile', component: PatientProfileComponent },
  { path: '', redirectTo: 'explore', pathMatch: 'full' }
];
