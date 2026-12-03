import { Routes } from '@angular/router';
import { ReceptionistDeskComponent } from './receptionist-desk/receptionist-desk.component';

export const RECEPTIONIST_ROUTES: Routes = [
  { path: 'desk', component: ReceptionistDeskComponent },
  { path: '', redirectTo: 'desk', pathMatch: 'full' }
];
