import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DoctorProfile } from '../../core/models';
import { AuthService, ClinicService, I18nService, ReviewService, ToastService } from '../../core/services';
import { readFileAsDataUrl } from '../../core/utils/file-reader.util';

@Component({
  selector: 'app-doctor-profile',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-4xl px-4 py-7 sm:px-6 space-y-6">
      @if (profile(); as doc) {
        <div class="flex items-center justify-between">
          <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('nav.docProfile') }}</h1>
          <button
            type="button"
            (click)="save()"
            class="rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700 cursor-pointer"
          >
            {{ i18n.t('common.save') }}
          </button>
        </div>

        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div class="flex flex-wrap items-center gap-4 pb-4 border-b border-slate-100">
            @if (doc.avatarUrl) {
              <img [src]="doc.avatarUrl" alt="Doctor Avatar" class="h-20 w-20 rounded-2xl object-cover border-2 border-teal-200 shadow-xs" />
            } @else {
              <div class="flex h-20 w-20 items-center justify-center rounded-2xl text-2xl font-extrabold text-white" [class]="doc.avatarColor">
                {{ i18n.pick(doc.name).slice(0, 2) }}
              </div>
            }
            <div class="space-y-1.5">
              <!-- MULTI-CLINIC MODE BADGE COMMENTED OUT
              <span class="rounded-md bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700">
                {{ i18n.t('mode.' + doc.mode) }}
              </span>
              -->
              <h2 class="text-lg font-extrabold text-slate-900">{{ i18n.pick(doc.name) }}</h2>
              <p class="text-xs text-slate-500">★ {{ doc.rating }} ({{ doc.reviewCount }} {{ i18n.t('review.reviewsCount') }})</p>
              <div class="flex flex-wrap items-center gap-2 pt-1">
                <label class="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer">
                  {{ i18n.lang() === 'ar' ? 'تغيير الصورة الشخصية' : 'Upload / Change Photo' }}
                  <input type="file" accept="image/*" class="hidden" (change)="onAvatarChange($event)" />
                </label>
                @if (doc.avatarUrl) {
                  <button
                    type="button"
                    (click)="doc.avatarUrl = undefined"
                    class="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 cursor-pointer"
                  >
                    {{ i18n.lang() === 'ar' ? 'استعادة الافتراضية' : 'Reset Default' }}
                  </button>
                }
              </div>
            </div>
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fullNameAr') }}</label>
              <input type="text" [(ngModel)]="doc.name.ar" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fullNameEn') }}</label>
              <input type="text" [(ngModel)]="doc.name.en" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                {{ i18n.lang() === 'ar' ? 'المسمى الوظيفي (عربي)' : 'Title (AR)' }}
              </label>
              <input type="text" [(ngModel)]="doc.title.ar" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                {{ i18n.lang() === 'ar' ? 'المسمى الوظيفي (إنجليزي)' : 'Title (EN)' }}
              </label>
              <input type="text" [(ngModel)]="doc.title.en" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.specialty') }}</label>
              <select [(ngModel)]="doc.specialtyId" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm">
                @for (sp of specialties(); track sp.id) {
                  <option [value]="sp.id">{{ i18n.pick(sp.name) }}</option>
                }
              </select>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fee') }}</label>
                <input type="number" [(ngModel)]="doc.consultationFee" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('common.yearsExp') }}</label>
                <input type="number" [(ngModel)]="doc.experienceYears" class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
              </div>
            </div>
          </div>

          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Bio (AR)</label>
              <textarea rows="3" [(ngModel)]="doc.bio.ar" class="w-full rounded-xl border border-slate-200 p-3 text-sm"></textarea>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Bio (EN)</label>
              <textarea rows="3" [(ngModel)]="doc.bio.en" class="w-full rounded-xl border border-slate-200 p-3 text-sm"></textarea>
            </div>
          </div>

          <!-- Follow-up Pricing Controls (Free or Paid with custom price) -->
          <div class="rounded-2xl border border-teal-200 bg-teal-50/40 p-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-sm font-extrabold text-teal-950">{{ i18n.t('visit.followUpSettings') }}</h3>
              <label class="flex items-center gap-2 text-xs font-bold text-teal-900 cursor-pointer">
                <input type="checkbox" [(ngModel)]="doc.followUpEnabled" class="h-4 w-4 accent-teal-600" />
                {{ i18n.t('visit.followUpEnable') }}
              </label>
            </div>

            @if (doc.followUpEnabled) {
              <div class="grid sm:grid-cols-3 gap-3 items-center pt-1">
                <button
                  type="button"
                  (click)="doc.followUpIsFree = true"
                  class="rounded-xl border px-3 py-2.5 text-xs font-extrabold transition cursor-pointer"
                  [class]="doc.followUpIsFree ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-white text-slate-700'"
                >
                  ✓ {{ i18n.t('visit.followUpFreeMode') }}
                </button>
                <button
                  type="button"
                  (click)="doc.followUpIsFree = false"
                  class="rounded-xl border px-3 py-2.5 text-xs font-extrabold transition cursor-pointer"
                  [class]="!doc.followUpIsFree ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 bg-white text-slate-700'"
                >
                  💵 {{ i18n.t('visit.followUpPaidMode') }}
                </button>

                @if (!doc.followUpIsFree) {
                  <div>
                    <label class="block text-[11px] font-bold text-slate-700 mb-1">
                      {{ i18n.t('visit.followUpPrice') }} ({{ i18n.t('common.currency') }})
                    </label>
                    <input
                      type="number"
                      min="0"
                      [(ngModel)]="doc.followUpFee"
                      class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold"
                    />
                  </div>
                }
              </div>
            }
          </div>

          <div class="flex flex-wrap gap-4 pt-2">
            <label class="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input type="checkbox" [(ngModel)]="doc.acceptsOnlinePayment" class="h-4 w-4 accent-teal-600" />
              {{ i18n.t('book.payOnlineCard') }}
            </label>
            <label class="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input type="checkbox" [(ngModel)]="doc.acceptsClinicPayment" class="h-4 w-4 accent-teal-600" />
              {{ i18n.t('book.payClinic') }}
            </label>
          </div>
        </div>

        <!-- Patient Reviews & Feedback -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 class="text-lg font-extrabold text-slate-900">
            {{ i18n.t('review.patientFeedback') }} ({{ reviews().length }})
          </h2>
          <div class="space-y-3">
            @for (rev of reviews(); track rev.id) {
              <div class="rounded-2xl border border-slate-200 p-4 space-y-1">
                <div class="flex items-center justify-between">
                  <span class="text-sm font-extrabold text-slate-900">{{ rev.patientName }}</span>
                  <span class="text-xs font-bold text-amber-500">
                    {{ '★'.repeat(rev.rating) }}{{ '☆'.repeat(5 - rev.rating) }}
                  </span>
                </div>
                <p class="text-xs text-slate-700 leading-relaxed">{{ rev.comment }}</p>
                <p class="text-[10px] text-slate-400">{{ rev.createdAt }}</p>
              </div>
            } @empty {
              <p class="text-xs text-slate-500">{{ i18n.t('review.noReviewsYet') }}</p>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class DoctorProfileComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly clinicService = inject(ClinicService);
  private readonly reviewService = inject(ReviewService);
  private readonly toast = inject(ToastService);

  readonly specialties = this.clinicService.specialties;
  readonly profile = signal<DoctorProfile | null>(null);

  readonly reviews = computed(() => {
    const docId = this.auth.currentUser()?.doctorId;
    return docId ? this.reviewService.getReviewsByDoctor(docId) : [];
  });

  ngOnInit(): void {
    const docId = this.auth.currentUser()?.doctorId;
    if (!docId) return;
    const found = this.clinicService.getDoctorById(docId);
    if (found) {
      this.profile.set(JSON.parse(JSON.stringify(found)));
    }
  }

  async onAvatarChange(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    const doc = this.profile();
    if (!file || !doc) return;
    doc.avatarUrl = await readFileAsDataUrl(file);
  }

  async save(): Promise<void> {
    const doc = this.profile();
    if (!doc) return;
    await this.clinicService.updateDoctorProfile(doc.id, doc);
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم تحديث البروفايل بنجاح' : 'Profile updated');
  }
}
