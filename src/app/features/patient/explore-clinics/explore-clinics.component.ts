import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Clinic, ClinicMode, DoctorProfile } from '../../../core/models';
import { ClinicService, I18nService } from '../../../core/services';
import { BookingWizardComponent } from '../booking-wizard/booking-wizard.component';

@Component({
  selector: 'app-explore-clinics',
  standalone: true,
  imports: [FormsModule, BookingWizardComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <!-- Hero Banner -->
      <div class="rounded-3xl bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 p-6 sm:p-8 text-white shadow-lg">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold">{{ i18n.t('explore.title') }}</h1>
            <p class="mt-2 text-sm text-teal-50 max-w-2xl">{{ i18n.t('explore.subtitle') }}</p>
          </div>

          <!-- Browse Mode Toggle: By Doctor vs By Clinic -->
          <div class="inline-flex rounded-2xl bg-white/15 p-1 backdrop-blur-xs self-start">
            <button
              type="button"
              (click)="browseMode.set('doctor')"
              class="rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
              [class.bg-white]="browseMode() === 'doctor'"
              [class.text-teal-800]="browseMode() === 'doctor'"
              [class.text-white]="browseMode() !== 'doctor'"
            >
              {{ i18n.t('explore.browseByDoctor') }}
            </button>
            <button
              type="button"
              (click)="browseMode.set('clinic')"
              class="rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer"
              [class.bg-white]="browseMode() === 'clinic'"
              [class.text-teal-800]="browseMode() === 'clinic'"
              [class.text-white]="browseMode() !== 'clinic'"
            >
              {{ i18n.t('explore.browseByClinic') }}
            </button>
          </div>
        </div>

        <!-- Filters -->
        <div class="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            [placeholder]="i18n.t('common.search')"
            class="rounded-2xl bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none shadow-xs"
          />
          <select
            [ngModel]="selectedSpecialty()"
            (ngModelChange)="selectedSpecialty.set($event)"
            class="rounded-2xl bg-white px-4 py-2.5 text-sm text-slate-900 outline-none shadow-xs"
          >
            <option value="">{{ i18n.t('explore.filterSpecialty') }}</option>
            @for (sp of clinicService.specialties(); track sp.id) {
              <option [value]="sp.id">{{ i18n.pick(sp.name) }}</option>
            }
          </select>
          <select
            [ngModel]="selectedMode()"
            (ngModelChange)="selectedMode.set($event)"
            class="rounded-2xl bg-white px-4 py-2.5 text-sm text-slate-900 outline-none shadow-xs"
          >
            <option value="">{{ i18n.t('explore.filterMode') }}</option>
            <option value="private">{{ i18n.t('mode.private') }}</option>
            <option value="group">{{ i18n.t('mode.group') }}</option>
          </select>
        </div>
      </div>

      <!-- Doctors Grid -->
      @if (browseMode() === 'doctor') {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          @for (doc of filteredDoctors(); track doc.id) {
            <div class="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md hover:border-teal-300">
              <div>
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3">
                    <div
                      class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold text-white"
                      [class]="doc.avatarColor"
                    >
                      {{ i18n.pick(doc.name).slice(0, 2) }}
                    </div>
                    <div>
                      <span
                        class="inline-block rounded-md px-2 py-0.5 text-[10px] font-bold mb-1"
                        [class.bg-teal-50]="doc.mode === 'private'"
                        [class.text-teal-700]="doc.mode === 'private'"
                        [class.bg-indigo-50]="doc.mode === 'group'"
                        [class.text-indigo-700]="doc.mode === 'group'"
                      >
                        {{ i18n.t('mode.' + doc.mode) }}
                      </span>
                      <h3 class="text-base font-extrabold text-slate-900">{{ i18n.pick(doc.name) }}</h3>
                      <p class="text-xs font-medium text-slate-500">{{ i18n.pick(doc.title) }}</p>
                    </div>
                  </div>
                  <span class="rounded-lg bg-amber-50 px-2 py-1 text-xs font-extrabold text-amber-600">
                    ★ {{ doc.rating }}
                  </span>
                </div>

                <p class="mt-3 text-xs leading-relaxed text-slate-600 line-clamp-2">
                  {{ i18n.pick(doc.bio) }}
                </p>

                <div class="mt-4 space-y-1.5 rounded-2xl bg-slate-50 p-3 text-xs text-slate-700">
                  <div class="flex justify-between">
                    <span class="text-slate-500">{{ i18n.lang() === 'ar' ? 'العيادة' : 'Clinic' }}:</span>
                    <span class="font-bold">{{ getClinicName(doc.clinicId) }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-slate-500">{{ i18n.t('auth.specialty') }}:</span>
                    <span class="font-bold text-teal-700">{{ getSpecialtyName(doc.specialtyId) }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-slate-500">{{ i18n.lang() === 'ar' ? 'الخبرة' : 'Experience' }}:</span>
                    <span class="font-bold">{{ doc.experienceYears }} {{ i18n.t('common.yearsExp') }}</span>
                  </div>
                </div>
              </div>

              <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <span class="block text-[11px] text-slate-400">{{ i18n.t('auth.fee') }}</span>
                  <span class="text-base font-extrabold text-slate-900">
                    {{ doc.consultationFee }} {{ i18n.t('common.currency') }}
                  </span>
                </div>
                <button
                  type="button"
                  (click)="openDoctorBooking(doc)"
                  class="rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-700 cursor-pointer"
                >
                  {{ i18n.t('explore.bookNow') }}
                </button>
              </div>
            </div>
          }
        </div>
      }

      <!-- Clinics / Medical Groups Grid -->
      @if (browseMode() === 'clinic') {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          @for (clinic of filteredClinics(); track clinic.id) {
            <div class="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition hover:shadow-md hover:border-teal-300">
              <div>
                <div class="flex items-start justify-between gap-4">
                  <div class="flex items-center gap-3.5">
                    <div
                      class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white font-extrabold text-lg shadow-sm"
                      [class]="clinic.logoColor"
                    >
                      {{ i18n.pick(clinic.name).slice(0, 2) }}
                    </div>
                    <div>
                      <span
                        class="inline-block rounded-md px-2 py-0.5 text-[10px] font-bold mb-1"
                        [class.bg-teal-50]="clinic.mode === 'private'"
                        [class.text-teal-700]="clinic.mode === 'private'"
                        [class.bg-sky-50]="clinic.mode === 'group'"
                        [class.text-sky-700]="clinic.mode === 'group'"
                      >
                        {{ i18n.t('mode.' + clinic.mode) }}
                      </span>
                      <h3 class="text-lg font-extrabold text-slate-900">{{ i18n.pick(clinic.name) }}</h3>
                      <p class="text-xs text-slate-500">{{ i18n.pick(clinic.city) }} • {{ i18n.pick(clinic.address) }}</p>
                    </div>
                  </div>
                  <span class="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-600">
                    ★ {{ clinic.rating }}
                  </span>
                </div>

                <p class="mt-3 text-xs leading-relaxed text-slate-600">
                  {{ i18n.pick(clinic.description) }}
                </p>

                <div class="mt-4 flex flex-wrap gap-1.5">
                  @for (spId of clinic.specialtyIds; track spId) {
                    <span class="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700">
                      {{ getSpecialtyName(spId) }}
                    </span>
                  }
                </div>
              </div>

              <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <span class="text-xs font-bold text-slate-600">
                  {{ getDoctorCount(clinic.id) }} {{ i18n.t('explore.doctorsCount') }}
                </span>
                <button
                  type="button"
                  (click)="openClinicBooking(clinic)"
                  class="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-teal-700 cursor-pointer"
                >
                  {{ i18n.t('explore.viewDoctors') }}
                </button>
              </div>
            </div>
          }
        </div>
      }
    </div>

    @if (wizardClinic()) {
      <app-booking-wizard
        [clinic]="wizardClinic()!"
        [preselectedDoctor]="wizardDoctor() ?? undefined"
        [bookingSource]="wizardSource()"
        (closed)="closeWizard()"
        (booked)="onBooked()"
      />
    }
  `
})
export class ExploreClinicsComponent {
  readonly clinicService = inject(ClinicService);
  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  readonly browseMode = signal<'doctor' | 'clinic'>('doctor');
  readonly searchQuery = signal('');
  readonly selectedSpecialty = signal('');
  readonly selectedMode = signal<'' | ClinicMode>('');

  readonly wizardClinic = signal<Clinic | null>(null);
  readonly wizardDoctor = signal<DoctorProfile | null>(null);
  readonly wizardSource = signal<'patient_by_doctor' | 'patient_by_clinic'>('patient_by_doctor');

  readonly filteredDoctors = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const spec = this.selectedSpecialty();
    const mode = this.selectedMode();

    return this.clinicService.doctors().filter((doc) => {
      if (spec && doc.specialtyId !== spec) return false;
      if (mode && doc.mode !== mode) return false;
      if (!q) return true;
      const clinicName = this.getClinicName(doc.clinicId).toLowerCase();
      return (
        doc.name.ar.toLowerCase().includes(q) ||
        doc.name.en.toLowerCase().includes(q) ||
        doc.title.ar.toLowerCase().includes(q) ||
        doc.title.en.toLowerCase().includes(q) ||
        clinicName.includes(q)
      );
    });
  });

  readonly filteredClinics = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const spec = this.selectedSpecialty();
    const mode = this.selectedMode();

    return this.clinicService.clinics().filter((c) => {
      if (spec && !c.specialtyIds.includes(spec)) return false;
      if (mode && c.mode !== mode) return false;
      if (!q) return true;
      return (
        c.name.ar.toLowerCase().includes(q) ||
        c.name.en.toLowerCase().includes(q) ||
        c.city.ar.toLowerCase().includes(q) ||
        c.city.en.toLowerCase().includes(q)
      );
    });
  });

  getClinicName(clinicId: string): string {
    const c = this.clinicService.getClinicById(clinicId);
    return c ? this.i18n.pick(c.name) : '';
  }

  getSpecialtyName(spId: string): string {
    const sp = this.clinicService.getSpecialtyById(spId);
    return sp ? this.i18n.pick(sp.name) : '';
  }

  getDoctorCount(clinicId: string): number {
    return this.clinicService.getDoctorsByClinic(clinicId).length;
  }

  openDoctorBooking(doc: DoctorProfile): void {
    const clinic = this.clinicService.getClinicById(doc.clinicId);
    if (!clinic) return;
    this.wizardClinic.set(clinic);
    this.wizardDoctor.set(doc);
    this.wizardSource.set('patient_by_doctor');
  }

  openClinicBooking(clinic: Clinic): void {
    this.wizardClinic.set(clinic);
    this.wizardDoctor.set(null);
    this.wizardSource.set('patient_by_clinic');
  }

  closeWizard(): void {
    this.wizardClinic.set(null);
    this.wizardDoctor.set(null);
  }

  onBooked(): void {
    this.closeWizard();
    this.router.navigateByUrl('/patient/appointments');
  }
}
