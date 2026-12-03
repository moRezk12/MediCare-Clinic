import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Clinic, ClinicMode, DoctorProfile } from '../../core/models';
import { ClinicService, I18nService } from '../../core/services';
import { BookingWizardComponent } from './booking-wizard.component';
import { DoctorPublicProfileModalComponent } from './doctor-public-profile-modal.component';

@Component({
  selector: 'app-explore-clinics',
  standalone: true,
  imports: [FormsModule, BookingWizardComponent, DoctorPublicProfileModalComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-7 sm:px-6 space-y-6">
      <!-- Top Hero + Mode Switcher -->
      <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 rounded-3xl bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 p-6 sm:p-8 text-white shadow-lg">
        <div>
          <h1 class="text-2xl sm:text-3xl font-extrabold">{{ i18n.t('explore.title') }}</h1>
          <p class="mt-1.5 text-sm text-teal-100 max-w-2xl">{{ i18n.t('explore.subtitle') }}</p>
        </div>

        <div class="inline-flex rounded-2xl bg-white/15 p-1 backdrop-blur-xs self-start">
          <button
            type="button"
            (click)="browseMode.set('doctors')"
            class="rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
            [class]="browseMode() === 'doctors' ? 'bg-white text-teal-900 shadow-xs' : 'text-white hover:bg-white/10'"
          >
            {{ i18n.t('explore.browseByDoctor') }}
          </button>
          <button
            type="button"
            (click)="browseMode.set('clinics')"
            class="rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
            [class]="browseMode() === 'clinics' ? 'bg-white text-teal-900 shadow-xs' : 'text-white hover:bg-white/10'"
          >
            {{ i18n.t('explore.browseByClinic') }}
          </button>
        </div>
      </div>

      <!-- Filters Bar -->
      <div class="grid gap-3 sm:grid-cols-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <input
          type="text"
          [ngModel]="searchQuery()"
          (ngModelChange)="searchQuery.set($event)"
          [placeholder]="i18n.t('common.search')"
          class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
        />

        <select
          [ngModel]="selectedSpecialty()"
          (ngModelChange)="selectedSpecialty.set($event)"
          class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium focus:border-teal-500 focus:outline-none"
        >
          <option value="">{{ i18n.t('explore.filterSpecialty') }}</option>
          @for (sp of specialties(); track sp.id) {
            <option [value]="sp.id">{{ i18n.pick(sp.name) }}</option>
          }
        </select>

        <select
          [ngModel]="selectedMode()"
          (ngModelChange)="selectedMode.set($event)"
          class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium focus:border-teal-500 focus:outline-none"
        >
          <option value="">{{ i18n.t('explore.filterMode') }}</option>
          <option value="private">{{ i18n.t('mode.private') }}</option>
          <option value="group">{{ i18n.t('mode.group') }}</option>
        </select>
      </div>

      <!-- Doctors View -->
      @if (browseMode() === 'doctors') {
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
                      <span
                        class="inline-block rounded-md px-2 py-0.5 text-[10px] font-bold mb-1"
                        [class]="doc.mode === 'private' ? 'bg-teal-50 text-teal-700' : 'bg-sky-50 text-sky-700'"
                      >
                        {{ i18n.t('mode.' + doc.mode) }}
                      </span>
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
                    <span>{{ i18n.lang() === 'ar' ? 'العيادة / المركز' : 'Clinic' }}</span>
                    <strong class="text-slate-900 truncate max-w-[160px]">{{ clinicName(doc.clinicId) }}</strong>
                  </div>
                  <div class="flex items-center justify-between">
                    <span>{{ i18n.t('auth.fee') }}</span>
                    <strong class="text-teal-700">{{ doc.consultationFee }} {{ i18n.t('common.currency') }}</strong>
                  </div>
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
      } @else {
        <!-- Clinics / Medical Centers View -->
        <div class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          @for (clinic of filteredClinics(); track clinic.id) {
            <div class="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs transition hover:shadow-md hover:border-teal-300">
              <div>
                <div class="h-24 bg-gradient-to-r p-5 flex items-end justify-between text-white" [class]="clinic.logoColor">
                  <span class="rounded-full bg-white/20 backdrop-blur-xs px-3 py-1 text-xs font-bold">
                    {{ i18n.t('mode.' + clinic.mode) }}
                  </span>
                  <span class="text-xs font-extrabold bg-black/20 px-2.5 py-1 rounded-full">
                    ★ {{ clinic.rating }}
                  </span>
                </div>

                <div class="p-5">
                  <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.pick(clinic.name) }}</h3>
                  <p class="mt-1 text-xs text-slate-500">{{ i18n.pick(clinic.city) }} • {{ i18n.pick(clinic.address) }}</p>
                  <p class="mt-3 text-xs leading-relaxed text-slate-600">
                    {{ i18n.pick(clinic.description) }}
                  </p>

                  <div class="mt-4 flex flex-wrap gap-1.5">
                    @for (spId of clinic.specialtyIds; track spId) {
                      <span class="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                        {{ specialtyName(spId) }}
                      </span>
                    }
                  </div>
                </div>
              </div>

              <div class="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3.5">
                <span class="text-xs font-bold text-slate-700">
                  {{ doctorsCount(clinic.id) }} {{ i18n.t('explore.doctorsCount') }}
                </span>
                <button
                  type="button"
                  (click)="openClinicBooking(clinic)"
                  class="rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-slate-800 cursor-pointer"
                >
                  {{ i18n.t('explore.viewDoctors') }}
                </button>
              </div>
            </div>
          }
        </div>
      }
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

  readonly browseMode = signal<'doctors' | 'clinics'>('doctors');
  readonly searchQuery = signal('');
  readonly selectedSpecialty = signal('');
  readonly selectedMode = signal<ClinicMode | ''>('');

  readonly inspectDoctor = signal<DoctorProfile | null>(null);
  readonly activeBookingClinic = signal<Clinic | null>(null);
  readonly activeBookingDoctorId = signal<string | undefined>(undefined);

  readonly specialties = this.clinicService.specialties;

  readonly filteredDoctors = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const sp = this.selectedSpecialty();
    const mode = this.selectedMode();

    return this.clinicService.doctors().filter((d) => {
      if (sp && d.specialtyId !== sp) return false;
      if (mode && d.mode !== mode) return false;
      if (!q) return true;
      return (
        d.name.ar.toLowerCase().includes(q) ||
        d.name.en.toLowerCase().includes(q) ||
        d.title.ar.toLowerCase().includes(q) ||
        d.title.en.toLowerCase().includes(q) ||
        this.clinicName(d.clinicId).toLowerCase().includes(q)
      );
    });
  });

  readonly filteredClinics = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const sp = this.selectedSpecialty();
    const mode = this.selectedMode();

    return this.clinicService.clinics().filter((c) => {
      if (mode && c.mode !== mode) return false;
      if (sp && !c.specialtyIds.includes(sp)) return false;
      if (!q) return true;
      return (
        c.name.ar.toLowerCase().includes(q) ||
        c.name.en.toLowerCase().includes(q) ||
        c.city.ar.toLowerCase().includes(q) ||
        c.city.en.toLowerCase().includes(q)
      );
    });
  });

  specialtyName(id: string): string {
    return this.i18n.pick(this.clinicService.getSpecialtyById(id)?.name);
  }

  clinicName(id: string): string {
    return this.i18n.pick(this.clinicService.getClinicById(id)?.name);
  }

  doctorsCount(clinicId: string): number {
    return this.clinicService.getDoctorsByClinic(clinicId).length;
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

  openClinicBooking(clinic: Clinic): void {
    this.activeBookingDoctorId.set(undefined);
    this.activeBookingClinic.set(clinic);
  }

  closeWizard(): void {
    this.activeBookingClinic.set(null);
    this.activeBookingDoctorId.set(undefined);
  }

  onBooked(): void {
    this.closeWizard();
    this.router.navigateByUrl('/patient/appointments');
  }
}
