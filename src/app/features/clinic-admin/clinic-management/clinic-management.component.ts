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
  templateUrl: './clinic-management.component.html',
  styleUrl: './clinic-management.component.css'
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
