import { Component, EventEmitter, Input, Output, computed, inject } from '@angular/core';
import { DoctorProfile } from '../../core/models';
import { ClinicService, I18nService, ReviewService } from '../../core/services';

@Component({
  selector: 'app-doctor-public-profile-modal',
  standalone: true,
  template: `
    @if (doctor) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs">
        <div class="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
          <!-- Header -->
          <div class="flex items-start justify-between gap-4 border-b border-slate-100 p-6 bg-gradient-to-r from-slate-900 to-teal-900 text-white rounded-t-3xl">
            <div class="flex items-center gap-4">
              @if (doctor.avatarUrl) {
                <img [src]="doctor.avatarUrl" [alt]="i18n.pick(doctor.name)" class="h-18 w-18 rounded-2xl object-cover border-2 border-white/30" />
              } @else {
                <div class="flex h-18 w-18 items-center justify-center rounded-2xl text-xl font-extrabold text-white border-2 border-white/20" [class]="doctor.avatarColor">
                  {{ i18n.pick(doctor.name).slice(0, 2) }}
                </div>
              }
              <div>
                <!-- MULTI-CLINIC MODE BADGE COMMENTED OUT
                <span class="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-teal-200 mb-1">
                  {{ i18n.t('mode.' + doctor.mode) }}
                </span>
                -->
                <h3 class="text-xl font-extrabold">{{ i18n.pick(doctor.name) }}</h3>
                <p class="text-xs text-slate-200">{{ i18n.pick(doctor.title) }}</p>
                <div class="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  <span class="font-extrabold text-amber-300">★ {{ doctor.rating }} ({{ doctor.reviewCount }} {{ i18n.t('review.reviewsCount') }})</span>
                  <span class="text-teal-200 font-bold">{{ i18n.t('visit.consultation') }}: {{ doctor.consultationFee }} {{ i18n.t('common.currency') }}</span>
                  @if (doctor.followUpEnabled) {
                    <span class="rounded-lg bg-white/15 px-2 py-0.5 text-emerald-200 font-bold">
                      {{ i18n.t('visit.followUp') }}: {{ doctor.followUpIsFree ? i18n.t('visit.free') : doctor.followUpFee + ' ' + i18n.t('common.currency') }}
                    </span>
                  }
                </div>
              </div>
            </div>

            <button
              type="button"
              (click)="closed.emit()"
              class="rounded-xl p-2 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div class="p-6 space-y-6">
            <!-- Bio & Qualifications -->
            <div class="space-y-3">
              <p class="text-sm leading-relaxed text-slate-700">{{ i18n.pick(doctor.bio) }}</p>
              @if (doctor.qualifications.length) {
                <div class="flex flex-wrap gap-2">
                  @for (q of doctor.qualifications; track $index) {
                    <span class="rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 border border-teal-100">
                      🎓 {{ i18n.pick(q) }}
                    </span>
                  }
                </div>
              }
            </div>

            <!-- Schedule Summary (Fixed + Variable) -->
            <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                {{ i18n.t('sched.fixedDays') }}
              </h4>
              <div class="flex flex-wrap gap-1.5">
                @for (d of fixedOpenDays(); track d.dayOfWeek) {
                  <span class="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-800">
                    {{ dayName(d.dayOfWeek) }} ({{ d.startTime }} - {{ d.endTime }})
                  </span>
                }
              </div>

              @if (variableDates().length) {
                <h4 class="text-xs font-extrabold uppercase tracking-wider text-sky-700 pt-2">
                  {{ i18n.t('sched.variableDates') }}
                </h4>
                <div class="flex flex-wrap gap-1.5">
                  @for (v of variableDates(); track v.id) {
                    <span class="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1 text-xs font-bold text-sky-900">
                      {{ v.date }} ({{ v.startTime }} - {{ v.endTime }})
                    </span>
                  }
                </div>
              }
            </div>

            <!-- Patient Reviews & Feedback -->
            <div class="space-y-3">
              <h4 class="text-base font-extrabold text-slate-900">
                {{ i18n.t('review.patientFeedback') }} ({{ reviews().length }})
              </h4>

              <div class="space-y-3 max-h-64 overflow-y-auto">
                @for (rev of reviews(); track rev.id) {
                  <div class="rounded-2xl border border-slate-200 p-4 space-y-1.5">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2">
                        @if (rev.patientAvatarUrl) {
                          <img [src]="rev.patientAvatarUrl" alt="" class="h-7 w-7 rounded-full object-cover" />
                        } @else {
                          <span class="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                            {{ rev.patientName.slice(0, 1) }}
                          </span>
                        }
                        <span class="text-xs font-extrabold text-slate-900">{{ rev.patientName }}</span>
                      </div>
                      <span class="text-xs font-bold text-amber-500">
                        {{ '★'.repeat(rev.rating) }}{{ '☆'.repeat(5 - rev.rating) }}
                      </span>
                    </div>
                    <p class="text-xs text-slate-700 leading-relaxed">{{ rev.comment }}</p>
                    <p class="text-[10px] text-slate-400">{{ rev.createdAt }}</p>
                  </div>
                } @empty {
                  <p class="text-xs text-slate-500 rounded-xl bg-slate-50 p-4 text-center">
                    {{ i18n.t('review.noReviewsYet') }}
                  </p>
                }
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4 rounded-b-3xl">
            <button
              type="button"
              (click)="closed.emit()"
              class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
            >
              {{ i18n.t('common.close') }}
            </button>
            <button
              type="button"
              (click)="bookClicked.emit(doctor)"
              class="rounded-xl bg-teal-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-teal-700 cursor-pointer"
            >
              {{ i18n.t('explore.bookNow') }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class DoctorPublicProfileModalComponent {
  readonly i18n = inject(I18nService);
  private readonly clinicService = inject(ClinicService);
  private readonly reviewService = inject(ReviewService);

  @Input() doctor: DoctorProfile | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() bookClicked = new EventEmitter<DoctorProfile>();

  readonly reviews = computed(() =>
    this.doctor ? this.reviewService.getReviewsByDoctor(this.doctor.id) : []
  );

  readonly fixedOpenDays = computed(() => {
    if (!this.doctor) return [];
    return this.clinicService
      .getScheduleConfig(this.doctor.id)
      .weeklyDays.filter((d) => d.isOpen);
  });

  readonly variableDates = computed(() => {
    if (!this.doctor) return [];
    const today = new Date().toISOString().slice(0, 10);
    return (this.clinicService.getScheduleConfig(this.doctor.id).variableDates ?? []).filter(
      (v) => v.date >= today
    );
  });

  dayName(dayOfWeek: number): string {
    const ar = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return this.i18n.lang() === 'ar' ? ar[dayOfWeek] : en[dayOfWeek];
  }
}
