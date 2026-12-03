import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DoctorProfile } from '../../../core/models';
import { AuthService, ClinicService, I18nService, ToastService } from '../../../core/services';

@Component({
  selector: 'app-doctor-profile',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('nav.docProfile') }}</h1>
        <p class="text-xs text-slate-500 mt-1">
          {{ i18n.lang() === 'ar'
            ? 'تظهر هذه البيانات للمرضى عند البحث والحجز'
            : 'This profile is displayed to patients when browsing and booking' }}
        </p>
      </div>

      @if (profile(); as doc) {
        <div class="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
          <div class="flex items-center gap-4 border-b border-slate-100 pb-5">
            <div
              class="flex h-16 w-16 items-center justify-center rounded-2xl text-xl font-extrabold text-white"
              [class]="doc.avatarColor"
            >
              {{ i18n.pick(doc.name).slice(0, 2) }}
            </div>
            <div>
              <span class="inline-block rounded-md bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-700 mb-1">
                {{ i18n.t('mode.' + doc.mode) }}
              </span>
              <h2 class="text-lg font-extrabold text-slate-900">{{ i18n.pick(doc.name) }}</h2>
              <p class="text-xs text-slate-500">{{ i18n.pick(doc.title) }}</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fullNameAr') }}</label>
              <input type="text" [(ngModel)]="doc.name.ar" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fullNameEn') }}</label>
              <input type="text" [(ngModel)]="doc.name.en" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                {{ i18n.lang() === 'ar' ? 'المسمى الوظيفي (عربي)' : 'Title (AR)' }}
              </label>
              <input type="text" [(ngModel)]="doc.title.ar" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                {{ i18n.lang() === 'ar' ? 'المسمى الوظيفي (إنجليزي)' : 'Title (EN)' }}
              </label>
              <input type="text" [(ngModel)]="doc.title.en" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.specialty') }}</label>
              <select [(ngModel)]="doc.specialtyId" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm">
                @for (sp of clinicService.specialties(); track sp.id) {
                  <option [value]="sp.id">{{ i18n.pick(sp.name) }}</option>
                }
              </select>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('auth.fee') }}</label>
                <input type="number" [(ngModel)]="doc.consultationFee" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">{{ i18n.t('common.yearsExp') }}</label>
                <input type="number" [(ngModel)]="doc.experienceYears" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold" />
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                {{ i18n.lang() === 'ar' ? 'نبذة تعريفية (عربي)' : 'Bio (AR)' }}
              </label>
              <textarea [(ngModel)]="doc.bio.ar" rows="3" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"></textarea>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                {{ i18n.lang() === 'ar' ? 'نبذة تعريفية (إنجليزي)' : 'Bio (EN)' }}
              </label>
              <textarea [(ngModel)]="doc.bio.en" rows="3" class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"></textarea>
            </div>
          </div>

          <div class="flex flex-wrap gap-6 pt-2">
            <label class="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input type="checkbox" [(ngModel)]="doc.acceptsOnlinePayment" class="h-4 w-4 accent-teal-600" />
              {{ i18n.t('book.payOnlineCard') }}
            </label>
            <label class="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input type="checkbox" [(ngModel)]="doc.acceptsClinicPayment" class="h-4 w-4 accent-teal-600" />
              {{ i18n.t('book.payClinic') }}
            </label>
          </div>

          <div class="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="button"
              (click)="saveProfile()"
              class="rounded-2xl bg-teal-600 px-8 py-3 text-sm font-extrabold text-white shadow-md shadow-teal-600/20 hover:bg-teal-700 cursor-pointer"
            >
              {{ i18n.t('common.save') }}
            </button>
          </div>
        </div>
      }
    </div>
  `
})
export class DoctorProfileComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly clinicService = inject(ClinicService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly profile = signal<DoctorProfile | null>(null);

  ngOnInit(): void {
    const docId = this.auth.currentUser()?.doctorId;
    if (!docId) return;
    const found = this.clinicService.getDoctorById(docId);
    if (found) {
      this.profile.set(structuredClone(found));
    }
  }

  async saveProfile(): Promise<void> {
    const doc = this.profile();
    if (!doc) return;
    await this.clinicService.updateDoctorProfile(doc.id, structuredClone(doc));
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تم تحديث البروفايل بنجاح' : 'Profile updated successfully'
    );
  }
}
