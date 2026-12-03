import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReceptionistPermission, UserAccount } from '../../../core/models';
import {
  AppointmentService,
  AuthService,
  ClinicService,
  I18nService,
  StaffService,
  ToastService
} from '../../../core/services';

@Component({
  selector: 'app-clinic-management',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      @if (clinic(); as c) {
        <!-- Header -->
        <div class="rounded-3xl bg-gradient-to-r from-slate-900 to-indigo-950 p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span class="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold mb-2">
              {{ i18n.t('mode.' + c.mode) }}
            </span>
            <h1 class="text-2xl font-extrabold">{{ i18n.pick(c.name) }}</h1>
            <p class="text-xs text-slate-300 mt-1">{{ i18n.pick(c.city) }} • {{ i18n.pick(c.address) }}</p>
          </div>
          <div class="grid grid-cols-3 gap-3 text-center">
            <div class="rounded-2xl bg-white/10 px-4 py-3">
              <p class="text-lg font-extrabold">{{ clinicDoctors().length }}</p>
              <p class="text-[11px] text-slate-300">{{ i18n.lang() === 'ar' ? 'الأطباء' : 'Doctors' }}</p>
            </div>
            <div class="rounded-2xl bg-white/10 px-4 py-3">
              <p class="text-lg font-extrabold">{{ receptionists().length }}</p>
              <p class="text-[11px] text-slate-300">{{ i18n.lang() === 'ar' ? 'الاستقبال' : 'Reception' }}</p>
            </div>
            <div class="rounded-2xl bg-white/10 px-4 py-3">
              <p class="text-lg font-extrabold">{{ clinicAppointments().length }}</p>
              <p class="text-[11px] text-slate-300">{{ i18n.lang() === 'ar' ? 'الحجوزات' : 'Bookings' }}</p>
            </div>
          </div>
        </div>

        <!-- Receptionists & RBAC Permissions -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-extrabold text-slate-900">
                {{ i18n.lang() === 'ar' ? 'طاقم الاستقبال والصلاحيات (Permissions)' : 'Receptionists & Granular Permissions' }}
              </h2>
              <p class="text-xs text-slate-500">
                {{ i18n.lang() === 'ar'
                  ? 'فعّل أو عطّل صلاحيات كل موظف استقبال لحظياً (لا يرى موظف الاستقبال الروشتات أو التشخيص الطبي)'
                  : 'Toggle per-receptionist permissions in real time (medical prescriptions remain private to doctors)' }}
              </p>
            </div>
            <button
              type="button"
              (click)="showAddReceptionist.set(!showAddReceptionist())"
              class="rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700 cursor-pointer self-start"
            >
              + {{ i18n.lang() === 'ar' ? 'إضافة موظف استقبال' : 'Add Receptionist' }}
            </button>
          </div>

          <!-- New Receptionist Form -->
          @if (showAddReceptionist()) {
            <form (ngSubmit)="createReceptionist()" class="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  name="recNameAr"
                  [(ngModel)]="recForm.nameAr"
                  required
                  [placeholder]="i18n.t('auth.fullNameAr')"
                  class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  name="recNameEn"
                  [(ngModel)]="recForm.nameEn"
                  [placeholder]="i18n.t('auth.fullNameEn')"
                  class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  name="recEmail"
                  [(ngModel)]="recForm.email"
                  required
                  [placeholder]="i18n.t('auth.email')"
                  class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="tel"
                  name="recPhone"
                  [(ngModel)]="recForm.phone"
                  required
                  [placeholder]="i18n.t('auth.phone')"
                  class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div class="flex justify-end gap-2">
                <button
                  type="button"
                  (click)="showAddReceptionist.set(false)"
                  class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  {{ i18n.t('common.cancel') }}
                </button>
                <button
                  type="submit"
                  class="rounded-xl bg-slate-900 px-5 py-2 text-xs font-extrabold text-white cursor-pointer"
                >
                  {{ i18n.t('common.add') }}
                </button>
              </div>
            </form>
          }

          <!-- Receptionists List -->
          <div class="space-y-4">
            @for (rec of receptionists(); track rec.id) {
              <div class="rounded-2xl border border-slate-200 p-5 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <h3 class="text-base font-extrabold text-slate-900">{{ i18n.pick(rec.name) }}</h3>
                      <span
                        class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        [class.bg-emerald-100]="rec.isActive"
                        [class.text-emerald-800]="rec.isActive"
                        [class.bg-rose-100]="!rec.isActive"
                        [class.text-rose-800]="!rec.isActive"
                      >
                        {{ rec.isActive ? (i18n.lang() === 'ar' ? 'نشط' : 'Active') : (i18n.lang() === 'ar' ? 'معطل' : 'Disabled') }}
                      </span>
                    </div>
                    <p class="text-xs text-slate-500">{{ rec.email }} • {{ rec.phone }}</p>
                  </div>

                  <button
                    type="button"
                    (click)="toggleActive(rec)"
                    class="rounded-xl border border-slate-300 px-3.5 py-1.5 text-xs font-bold hover:bg-slate-100 cursor-pointer"
                  >
                    {{ rec.isActive ? (i18n.lang() === 'ar' ? 'تعطيل الحساب' : 'Disable') : (i18n.lang() === 'ar' ? 'تفعيل الحساب' : 'Enable') }}
                  </button>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  @for (perm of staffService.allPermissions; track perm) {
                    <label
                      class="flex items-center gap-2.5 rounded-xl border p-2.5 text-xs font-bold cursor-pointer transition"
                      [class.border-teal-300]="hasPerm(rec, perm)"
                      [class.bg-teal-50/50]="hasPerm(rec, perm)"
                      [class.border-slate-200]="!hasPerm(rec, perm)"
                    >
                      <input
                        type="checkbox"
                        [checked]="hasPerm(rec, perm)"
                        (change)="togglePerm(rec, perm)"
                        class="h-4 w-4 accent-teal-600"
                      />
                      <span class="text-slate-800">{{ i18n.t('perm.' + perm) }}</span>
                    </label>
                  }
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Group Doctors Management -->
        @if (c.mode === 'group') {
          <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 class="text-lg font-extrabold text-slate-900">
                {{ i18n.lang() === 'ar' ? 'أطباء المركز الطبي' : 'Medical Group Doctors' }}
              </h2>
              <button
                type="button"
                (click)="showAddDoctor.set(!showAddDoctor())"
                class="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700 cursor-pointer self-start"
              >
                + {{ i18n.lang() === 'ar' ? 'إضافة دكتور للمركز' : 'Add Doctor to Center' }}
              </button>
            </div>

            @if (showAddDoctor()) {
              <form (ngSubmit)="addDoctor()" class="rounded-2xl border border-sky-200 bg-sky-50/40 p-5 space-y-3">
                <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    name="docNameAr"
                    [(ngModel)]="docForm.nameAr"
                    required
                    [placeholder]="i18n.t('auth.fullNameAr')"
                    class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    name="docTitleAr"
                    [(ngModel)]="docForm.titleAr"
                    required
                    [placeholder]="i18n.lang() === 'ar' ? 'المسمى الوظيفي' : 'Title'"
                    class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <select
                    name="docSpec"
                    [(ngModel)]="docForm.specialtyId"
                    class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    @for (sp of clinicService.specialties(); track sp.id) {
                      <option [value]="sp.id">{{ i18n.pick(sp.name) }}</option>
                    }
                  </select>
                  <input
                    type="number"
                    name="docFee"
                    [(ngModel)]="docForm.fee"
                    required
                    [placeholder]="i18n.t('auth.fee')"
                    class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div class="flex justify-end gap-2">
                  <button type="button" (click)="showAddDoctor.set(false)" class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold cursor-pointer">
                    {{ i18n.t('common.cancel') }}
                  </button>
                  <button type="submit" class="rounded-xl bg-sky-700 px-5 py-2 text-xs font-extrabold text-white cursor-pointer">
                    {{ i18n.t('common.add') }}
                  </button>
                </div>
              </form>
            }

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              @for (doc of clinicDoctors(); track doc.id) {
                <div class="rounded-2xl border border-slate-200 p-4 space-y-2">
                  <div class="flex items-center gap-3">
                    <div class="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-extrabold text-white" [class]="doc.avatarColor">
                      {{ i18n.pick(doc.name).slice(0, 2) }}
                    </div>
                    <div class="min-w-0">
                      <p class="truncate text-sm font-extrabold text-slate-900">{{ i18n.pick(doc.name) }}</p>
                      <p class="truncate text-xs text-slate-500">{{ i18n.pick(doc.title) }}</p>
                    </div>
                  </div>
                  <div class="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                    <span class="font-bold text-teal-700">{{ doc.consultationFee }} {{ i18n.t('common.currency') }}</span>
                    <span class="text-slate-500">★ {{ doc.rating }}</span>
                  </div>
                </div>
              }
            </div>
          </div>
        }
      }
    </div>
  `
})
export class ClinicManagementComponent {
  readonly i18n = inject(I18nService);
  readonly clinicService = inject(ClinicService);
  readonly staffService = inject(StaffService);
  private readonly auth = inject(AuthService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly toast = inject(ToastService);

  readonly showAddReceptionist = signal(false);
  readonly showAddDoctor = signal(false);

  recForm = { nameAr: '', nameEn: '', email: '', phone: '' };
  docForm = { nameAr: '', titleAr: '', specialtyId: 'spec_internal', fee: 350 };

  readonly clinic = computed(() => {
    const clinicId = this.auth.currentUser()?.clinicId;
    return clinicId ? this.clinicService.getClinicById(clinicId) : undefined;
  });

  readonly clinicDoctors = computed(() => {
    const c = this.clinic();
    return c ? this.clinicService.getDoctorsByClinic(c.id) : [];
  });

  readonly receptionists = computed(() => {
    const c = this.clinic();
    return c ? this.staffService.getReceptionistsByClinic(c.id) : [];
  });

  readonly clinicAppointments = computed(() => {
    const c = this.clinic();
    return c ? this.appointmentService.getByClinic(c.id) : [];
  });

  hasPerm(user: UserAccount, perm: ReceptionistPermission): boolean {
    return user.permissions?.includes(perm) ?? false;
  }

  async togglePerm(user: UserAccount, perm: ReceptionistPermission): Promise<void> {
    const current = user.permissions ?? [];
    const next = current.includes(perm)
      ? current.filter((p) => p !== perm)
      : [...current, perm];
    await this.staffService.updateReceptionistPermissions(user.id, next);
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم تحديث الصلاحيات' : 'Permissions updated');
  }

  async toggleActive(user: UserAccount): Promise<void> {
    await this.staffService.toggleReceptionistActive(user.id, !user.isActive);
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم تحديث حالة الحساب' : 'Account status updated');
  }

  async createReceptionist(): Promise<void> {
    const c = this.clinic();
    if (!c || !this.recForm.nameAr || !this.recForm.email) return;
    await this.staffService.createReceptionist({
      clinicId: c.id,
      nameAr: this.recForm.nameAr,
      nameEn: this.recForm.nameEn || this.recForm.nameAr,
      email: this.recForm.email,
      phone: this.recForm.phone,
      password: '123456',
      permissions: ['view_appointments', 'checkin_patient', 'collect_payment']
    });
    this.recForm = { nameAr: '', nameEn: '', email: '', phone: '' };
    this.showAddReceptionist.set(false);
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم إضافة موظف الاستقبال' : 'Receptionist added');
  }

  async addDoctor(): Promise<void> {
    const c = this.clinic();
    if (!c || !this.docForm.nameAr) return;
    await this.clinicService.addDoctorToGroup(c.id, {
      userId: `u_doc_${Date.now()}`,
      clinicId: c.id,
      mode: 'group',
      name: { ar: this.docForm.nameAr, en: this.docForm.nameAr },
      title: { ar: this.docForm.titleAr || 'أخصائي', en: this.docForm.titleAr || 'Specialist' },
      bio: { ar: 'طبيب بالمركز الطبي', en: 'Medical Center Physician' },
      specialtyId: this.docForm.specialtyId,
      consultationFee: this.docForm.fee,
      currency: 'EGP',
      experienceYears: 7,
      rating: 5.0,
      reviewCount: 1,
      avatarColor: 'bg-teal-600',
      qualifications: [],
      languages: ['العربية', 'English'],
      acceptsOnlinePayment: true,
      acceptsClinicPayment: true
    });
    this.docForm = { nameAr: '', titleAr: '', specialtyId: 'spec_internal', fee: 350 };
    this.showAddDoctor.set(false);
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم إضافة الطبيب للمركز' : 'Doctor added to center');
  }
}
