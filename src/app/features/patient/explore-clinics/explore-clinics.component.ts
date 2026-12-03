import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Clinic, DoctorProfile } from '../../../core/models';
// import { ClinicMode } from '../../../core/models'; // MULTI-CLINIC COMMENTED OUT
import { ClinicService, I18nService } from '../../../core/services';
import { BookingWizardComponent } from '../booking-wizard/booking-wizard.component';
import { DoctorPublicProfileModalComponent } from '../doctor-public-profile-modal/doctor-public-profile-modal.component';

@Component({
  selector: 'app-explore-clinics',
  standalone: true,
  imports: [FormsModule, BookingWizardComponent, DoctorPublicProfileModalComponent],
  templateUrl: './explore-clinics.component.html',
  styleUrl: './explore-clinics.component.css'
})
export class ExploreClinicsComponent {
  readonly i18n = inject(I18nService);
  private readonly clinicService = inject(ClinicService);
  private readonly router = inject(Router);

  // MULTI-CLINIC STATE COMMENTED OUT FOR SINGLE CLINIC MODE
  // readonly browseMode = signal<'doctors' | 'clinics'>('doctors');
  // readonly searchQuery = signal('');
  // readonly selectedSpecialty = signal('');
  // readonly selectedMode = signal<ClinicMode | ''>('');

  readonly inspectDoctor = signal<DoctorProfile | null>(null);
  readonly activeBookingClinic = signal<Clinic | null>(null);
  readonly activeBookingDoctorId = signal<string | undefined>(undefined);

  readonly singleClinic = computed(() => this.clinicService.clinics()[0]);
  readonly filteredDoctors = computed(() => this.clinicService.doctors());

  /* MULTI-CLINIC COMPUTED FILTERS COMMENTED OUT
  readonly specialties = this.clinicService.specialties;
  readonly filteredClinics = computed(() => ...);
  */

  specialtyName(id: string): string {
    return this.i18n.pick(this.clinicService.getSpecialtyById(id)?.name);
  }

  openFromProfile(doc: DoctorProfile): void {
    this.inspectDoctor.set(null);
    this.openDoctorBooking(doc);
  }

  openDoctorBooking(doc: DoctorProfile): void {
    const clinic = this.clinicService.getClinicById(doc.clinicId);
    if (!clinic) return;
    this.activeBookingDoctorId.set(doc.id);
    this.activeBookingClinic.set(clinic);
  }

  /* MULTI-CLINIC BOOKING ENTRY COMMENTED OUT
  openClinicBooking(clinic: Clinic): void {
    this.activeBookingDoctorId.set(undefined);
    this.activeBookingClinic.set(clinic);
  }
  */

  closeWizard(): void {
    this.activeBookingClinic.set(null);
    this.activeBookingDoctorId.set(undefined);
  }

  onBooked(): void {
    this.closeWizard();
    this.router.navigateByUrl('/patient/appointments');
  }
}
