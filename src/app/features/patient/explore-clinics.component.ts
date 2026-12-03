import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Clinic, DoctorProfile } from '../../core/models';
// import { ClinicMode } from '../../core/models'; // MULTI-CLINIC COMMENTED OUT
import { ClinicService, I18nService } from '../../core/services';
import { BookingWizardComponent } from './booking-wizard.component';
import { DoctorPublicProfileModalComponent } from './doctor-public-profile-modal.component';

@Component({
  selector: 'app-explore-clinics',
  standalone: true,
  imports: [FormsModule, BookingWizardComponent, DoctorPublicProfileModalComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-7 sm:px-6 space-y-6">
      <!-- Single Clinic Hero Banner -->
      @if (singleClinic(); as clinic) {
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 p-6 sm:p-8 text-white shadow-lg">
          <div class="space-y-1.5">
            <span class="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              {{ i18n.pick(clinic.city) }} • {{ i18n.pick(clinic.address) }}
            </span>
            <h1 class="text-2xl sm:text-3xl font-extrabold">{{ i18n.pick(clinic.name) }}</h1>
            <p class="text-sm text-teal-100 max-w-2xl">{{ i18n.pick(clinic.description) }}</p>
          </div>

          <div class="flex items-center gap-3 self-start lg:self-center">
            <div class="rounded-2xl bg-white/15 px-4 py-2.5 text-center backdrop-blur-xs">
              <p class="text-lg font-extrabold text-amber-300">★ {{ clinic.rating }}</p>
              <p class="text-[11px] text-teal-100">{{ clinic.phone }}</p>
            </div>
          </div>

          <!-- MULTI-CLINIC MODE SWITCHER COMMENTED OUT FOR SINGLE CLINIC MODE
          <div class="inline-flex rounded-2xl bg-white/15 p-1 backdrop-blur-xs self-start">
            <button type="button" (click)="browseMode.set('doctors')">{{ i18n.t('explore.browseByDoctor') }}</button>
            <button type="button" (click)="browseMode.set('clinics')">{{ i18n.t('explore.browseByClinic') }}</button>
          </div>
          -->
        </div>
      }

      <!-- MULTI-CLINIC FILTERS BAR COMMENTED OUT FOR SINGLE CLINIC MODE
      <div class="grid gap-3 sm:grid-cols-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <input type="text" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" />
        <select [ngModel]="selectedSpecialty()" (ngModelChange)="selectedSpecialty.set($event)">...</select>
        <select [ngModel]="selectedMode()" (ngModelChange)="selectedMode.set($event)">...</select>
      </div>
      -->

      <!-- Clinic Doctor(s) View -->
      <div class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        @for (doc of filteredDoctors(); track doc.id) {
          <div class="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md hover:border-teal-300">
            <div>
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3">
                  @if (doc.avatarUrl) {
                    <img [src]="doc.avatarUrl" [alt]="i18n.pick(doc.name)" class="h-14 w-14 shrink-0 rounded-2xl object-cover border border-slate-200 shadow-sm" />
                  } @else {
                    <div
                      class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white shadow-sm"
                      [class]="doc.avatarColor"
                    >
                      {{ i18n.pick(doc.name).slice(0, 2) }}
                    </div>
                  }
                  <div>
                    <h3 class="text-base font-extrabold text-slate-900">{{ i18n.pick(doc.name) }}</h3>
                    <p class="text-xs font-medium text-slate-500">{{ i18n.pick(doc.title) }}</p>
                  </div>
                </div>
              </div>

              <p class="mt-3 text-xs leading-relaxed text-slate-600 line-clamp-2">
                {{ i18n.pick(doc.bio) }}
              </p>

              <div class="mt-4 space-y-1.5 rounded-2xl bg-slate-50 p-3 text-xs text-slate-600">
                <div class="flex items-center justify-between">
                  <span>{{ i18n.t('auth.specialty') }}</span>
                  <strong class="text-slate-900">{{ specialtyName(doc.specialtyId) }}</strong>
                </div>
                <div class="flex items-center justify-between">
                  <span>{{ i18n.t('auth.fee') }} ({{ i18n.t('visit.consultation') }})</span>
                  <strong class="text-teal-700">{{ doc.consultationFee }} {{ i18n.t('common.currency') }}</strong>
                </div>
                @if (doc.followUpEnabled) {
                  <div class="flex items-center justify-between">
                    <span>{{ i18n.t('visit.followUpPrice') }}</span>
                    <strong class="text-emerald-700">
                      {{ doc.followUpIsFree ? i18n.t('visit.free') : doc.followUpFee + ' ' + i18n.t('common.currency') }}
                    </strong>
                  </div>
                }
              </div>
            </div>

            <div class="mt-4 space-y-2.5 pt-3 border-t border-slate-100">
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-amber-600">
                  ★ {{ doc.rating }} ({{ doc.reviewCount }}) • {{ doc.experienceYears }} {{ i18n.t('common.yearsExp') }}
                </span>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  (click)="inspectDoctor.set(doc)"
                  class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {{ i18n.t('review.viewProfile') }}
                </button>
                <button
                  type="button"
                  (click)="openDoctorBooking(doc)"
                  class="rounded-xl bg-teal-600 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-teal-700 cursor-pointer"
                >
                  {{ i18n.t('explore.bookNow') }}
                </button>
              </div>
            </div>
          </div>
        }
      </div>

      <!-- MULTI-CLINIC GRID VIEW COMMENTED OUT FOR SINGLE CLINIC MODE
      @if (browseMode() === 'clinics') {
        <div class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          @for (clinic of filteredClinics(); track clinic.id) { ... }
        </div>
      }
      -->
    </div>

    <app-doctor-public-profile-modal
      [doctor]="inspectDoctor()"
      (closed)="inspectDoctor.set(null)"
      (bookClicked)="openFromProfile($event)"
    />

    @if (activeBookingClinic()) {
      <app-booking-wizard
        [clinic]="activeBookingClinic()!"
        [preselectedDoctorId]="activeBookingDoctorId()"
        (closed)="closeWizard()"
        (booked)="onBooked()"
      />
    }
  `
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
