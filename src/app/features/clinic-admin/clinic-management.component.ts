import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReceptionistPermission, UserAccount } from '../../core/models';
import {
  AppointmentService,
  AuthService,
  ClinicService,
  I18nService,
  StaffService,
  ToastService
} from '../../core/services';

@Component({
  selector: 'app-clinic-management',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-7 sm:px-6 space-y-8">
      @if (clinic(); as c) {
        <!-- Center Header & Stats -->
        <div class="rounded-3xl bg-gradient-to-r p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4" [class]="c.logoColor">
          <div>
            <!-- MULTI-CLINIC MODE BADGE COMMENTED OUT
            <span class="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold mb-2">
              {{ i18n.t('mode.' + c.mode) }}
            </span>
            -->
            <h1 class="text-2xl font-extrabold">{{ i18n.pick(c.name) }}</h1>
            <p class="text-xs text-white/85 mt-1">{{ i18n.pick(c.city) }} • {{ i18n.pick(c.address) }}</p>
          </div>

          <div class="grid grid-cols-2 gap-3 text-center">
            <!-- MULTI-CLINIC DOCTORS COUNT COMMENTED OUT
            <div class="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-xs">
              <p class="text-xl font-extrabold">{{ clinicDoctors().length }}</p>
              <p class="text-[11px] text-white/85">{{ i18n.lang() === 'ar' ? 'الأطباء' : 'Doctors' }}</p>
            </div>
            -->
            <div class="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-xs">
              <p class="text-xl font-extrabold">{{ clinicAppointments().length }}</p>
              <p class="text-[11px] text-white/85">{{ i18n.lang() === 'ar' ? 'إجمالي الحجوزات' : 'Bookings' }}</p>
            </div>
            <div class="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-xs">
              <p class="text-xl font-extrabold">{{ totalRevenue() }}</p>
              <p class="text-[11px] text-white/85">{{ i18n.t('common.currency') }}</p>
            </div>
          </div>
        </div>

        <!-- Receptionists & Granular Permissions -->
        <section class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-extrabold text-slate-900">
                {{ i18n.lang() === 'ar' ? 'موظفو الاستقبال والصلاحيات (Permissions)' : 'Receptionists & Permissions' }}
              </h2>
              <p class="text-xs text-slate-500">
                {{ i18n.lang() === 'ar' ? 'تحكم في كل صلاحية لموظف الاستقبال بشكل فوري' : 'Control granular permissions for each front-desk receptionist' }}
              </p>
            </div>

            <button
              type="button"
              (click)="showAddRecModal.set(true)"
              class="rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 cursor-pointer"
            >
              + {{ i18n.lang() === 'ar' ? 'إضافة موظف استقبال' : 'Add Receptionist' }}
            </button>
          </div>

          <div class="space-y-4">
            @for (rec of receptionists(); track rec.id) {
              <div class="rounded-2xl border border-slate-200 p-5 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 class="font-extrabold text-slate-900">{{ i18n.pick(rec.name) }}</h3>
                    <p class="text-xs text-slate-500">{{ rec.email }} • {{ rec.phone }}</p>
                  </div>

                  <button
                    type="button"
                    (click)="toggleActive(rec)"
                    class="rounded-xl px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                    [class]="rec.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'"
                  >
                    {{ rec.isActive ? (i18n.lang() === 'ar' ? 'حساب نشط' : 'Active') : (i18n.lang() === 'ar' ? 'معطل' : 'Disabled') }}
                  </button>
                </div>

                <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
                  @for (perm of allPermissions; track perm) {
                    <label class="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer hover:border-teal-300">
                      <input
                        type="checkbox"
                        [checked]="rec.permissions?.includes(perm)"
                        (change)="togglePermission(rec, perm)"
                        class="h-4 w-4 accent-teal-600"
                      />
                      <span>{{ i18n.t('perm.' + perm) }}</span>
                    </label>
                  }
                </div>
              </div>
            } @empty {
              <p class="text-sm text-slate-500">{{ i18n.t('common.noData') }}</p>
            }
          </div>
        </section>

        <!-- MULTI-CLINIC / GROUP DOCTORS MANAGEMENT COMMENTED OUT FOR SINGLE CLINIC MODE
        @if (c.mode === 'group') {
          <section class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            ...
          </section>
        }
        -->
      }
    </div>

    <!-- Add Receptionist Modal -->
    @if (showAddRecModal()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
        <div class="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
          <h3 class="text-lg font-extrabold text-slate-900">
            {{ i18n.lang() === 'ar' ? 'إضافة موظف استقبال جديد' : 'Add New Receptionist' }}
          </h3>
          <input type="text" [(ngModel)]="newRec.nameAr" [placeholder]="i18n.t('auth.fullNameAr')" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input type="text" [(ngModel)]="newRec.nameEn" [placeholder]="i18n.t('auth.fullNameEn')" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input type="email" [(ngModel)]="newRec.email" [placeholder]="i18n.t('auth.email')" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input type="tel" [(ngModel)]="newRec.phone" [placeholder]="i18n.t('auth.phone')" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          <input type="password" [(ngModel)]="newRec.password" [placeholder]="i18n.t('auth.password')" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />

          <div class="flex justify-end gap-2 pt-2">
            <button type="button" (click)="showAddRecModal.set(false)" class="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer">
              {{ i18n.t('common.cancel') }}
            </button>
            <button type="button" (click)="createReceptionist()" class="rounded-xl bg-slate-900 px-5 py-2 text-xs font-extrabold text-white cursor-pointer">
              {{ i18n.t('common.add') }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- MULTI-CLINIC ADD DOCTOR MODAL COMMENTED OUT FOR SINGLE CLINIC MODE
    @if (showAddDocModal()) { ... }
    -->
  `
})
export class ClinicManagementComponent {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly clinicService = inject(ClinicService);
  private readonly apptService = inject(AppointmentService);
  private readonly staffService = inject(StaffService);
  private readonly toast = inject(ToastService);

  readonly allPermissions = this.staffService.allPermissions;
  readonly specialties = this.clinicService.specialties;
  readonly showAddRecModal = signal(false);
  readonly showAddDocModal = signal(false);

  newRec = { nameAr: '', nameEn: '', email: '', phone: '', password: '' };
  newDoc = { nameAr: '', nameEn: '', titleAr: '', specialtyId: 'spec_internal', fee: 350 };

  readonly clinicId = computed(() => this.auth.currentUser()?.clinicId || '');
  readonly clinic = computed(() => {
    const id = this.clinicId();
    return id ? this.clinicService.getClinicById(id) : undefined;
  });

  readonly clinicDoctors = computed(() =>
    this.clinicId() ? this.clinicService.getDoctorsByClinic(this.clinicId()) : []
  );

  readonly clinicAppointments = computed(() =>
    this.clinicId() ? this.apptService.getByClinic(this.clinicId()) : []
  );

  readonly totalRevenue = computed(() =>
    this.clinicAppointments()
      .filter((a) => a.paymentStatus === 'paid')
      .reduce((acc, a) => acc + a.fee, 0)
  );

  readonly receptionists = computed(() =>
    this.clinicId() ? this.staffService.getReceptionistsByClinic(this.clinicId()) : []
  );

  async togglePermission(rec: UserAccount, perm: ReceptionistPermission): Promise<void> {
    const current = new Set(rec.permissions ?? []);
    if (current.has(perm)) {
      current.delete(perm);
    } else {
      current.add(perm);
    }
    await this.staffService.updateReceptionistPermissions(rec.id, Array.from(current));
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تم تحديث الصلاحيات فوراً' : 'Permissions updated'
    );
  }

  async toggleActive(rec: UserAccount): Promise<void> {
    await this.staffService.toggleReceptionistActive(rec.id, !rec.isActive);
  }

  async createReceptionist(): Promise<void> {
    if (!this.newRec.nameAr || !this.newRec.email) return;
    await this.staffService.createReceptionist({
      clinicId: this.clinicId(),
      nameAr: this.newRec.nameAr,
      nameEn: this.newRec.nameEn || this.newRec.nameAr,
      email: this.newRec.email,
      phone: this.newRec.phone || '01000000000',
      password: this.newRec.password || '123456',
      permissions: ['view_appointments', 'checkin_patient', 'collect_payment']
    });
    this.newRec = { nameAr: '', nameEn: '', email: '', phone: '', password: '' };
    this.showAddRecModal.set(false);
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تمت إضافة موظف الاستقبال' : 'Receptionist created'
    );
  }

  async addDoctorToGroup(): Promise<void> {
    if (!this.newDoc.nameAr) return;
    await this.clinicService.addDoctorToGroup(this.clinicId(), {
      userId: `u_doc_${Date.now()}`,
      clinicId: this.clinicId(),
      mode: 'group',
      name: { ar: this.newDoc.nameAr, en: this.newDoc.nameEn || this.newDoc.nameAr },
      title: { ar: this.newDoc.titleAr || 'أخصائي', en: this.newDoc.titleAr || 'Specialist' },
      bio: { ar: 'طبيب بالمركز الطبي', en: 'Center Physician' },
      specialtyId: this.newDoc.specialtyId,
      consultationFee: this.newDoc.fee || 350,
      followUpEnabled: true,
      followUpIsFree: false,
      followUpFee: 150,
      currency: 'EGP',
      experienceYears: 7,
      rating: 4.8,
      reviewCount: 1,
      avatarColor: 'bg-cyan-600',
      qualifications: [],
      languages: ['العربية', 'English'],
      acceptsOnlinePayment: true,
      acceptsClinicPayment: true
    });
    this.newDoc = { nameAr: '', nameEn: '', titleAr: '', specialtyId: 'spec_internal', fee: 350 };
    this.showAddDocModal.set(false);
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تمت إضافة الطبيب للمجموعة' : 'Doctor added to group'
    );
  }
}
