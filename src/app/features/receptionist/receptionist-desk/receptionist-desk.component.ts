import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Appointment, PaymentMethod, VisitType } from '../../../core/models';
import {
  AppointmentService,
  AuthService,
  ClinicService,
  I18nService,
  StaffService,
  ToastService
} from '../../../core/services';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-receptionist-desk',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent],
  templateUrl: './receptionist-desk.component.html',
  styleUrl: './receptionist-desk.component.css'
})
export class ReceptionistDeskComponent {
  readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);
  private readonly clinicService = inject(ClinicService);
  private readonly apptService = inject(AppointmentService);
  private readonly staffService = inject(StaffService);
  private readonly toast = inject(ToastService);

  readonly allPermissions = this.staffService.allPermissions;
  readonly search = signal('');
  readonly doctorFilter = signal('');
  readonly statusFilter = signal('');

  readonly showWalkin = signal(false);
  readonly walkinDoctorId = signal('');
  readonly walkinDate = signal(new Date().toISOString().slice(0, 10));
  readonly walkinTime = signal('');

  walkin = {
    patientName: '',
    patientPhone: '',
    visitType: 'consultation' as VisitType,
    paymentMethod: 'clinic_cash' as PaymentMethod
  };

  readonly clinicId = computed(() => this.auth.currentUser()?.clinicId || '');
  readonly clinic = computed(() =>
    this.clinicId() ? this.clinicService.getClinicById(this.clinicId()) : undefined
  );
  readonly clinicDoctors = computed(() =>
    this.clinicId() ? this.clinicService.getDoctorsByClinic(this.clinicId()) : []
  );

  readonly filteredAppointments = computed(() => {
    const q = this.search().trim().toLowerCase();
    const docId = this.doctorFilter();
    const status = this.statusFilter();

    return this.apptService.getByClinic(this.clinicId()).filter((a) => {
      if (docId && a.doctorId !== docId) return false;
      if (status && a.status !== status) return false;
      if (!q) return true;
      return (
        a.patientName.toLowerCase().includes(q) ||
        a.bookingCode.toLowerCase().includes(q) ||
        a.patientPhone.includes(q)
      );
    });
  });

  readonly walkinSlots = computed(() => {
    if (!this.walkinDoctorId() || !this.walkinDate()) return [];
    return this.clinicService.getAvailableSlots(this.walkinDoctorId(), this.walkinDate());
  });

  openWalkinModal(): void {
    const firstDoc = this.clinicDoctors()[0];
    this.walkinDoctorId.set(firstDoc?.id || '');
    this.walkinTime.set('');
    this.walkin = { patientName: '', patientPhone: '', visitType: 'consultation', paymentMethod: 'clinic_cash' };
    this.showWalkin.set(true);
  }

  async submitWalkin(): Promise<void> {
    await this.apptService.createBooking({
      patientId: `walkin_${Date.now()}`,
      patientName: this.walkin.patientName,
      patientPhone: this.walkin.patientPhone || '01000000000',
      clinicId: this.clinicId(),
      doctorId: this.walkinDoctorId(),
      date: this.walkinDate(),
      time: this.walkinTime(),
      visitType: this.walkin.visitType,
      reasonForVisit: 'حجز عن طريق الاستقبال',
      paymentMethod: this.walkin.paymentMethod,
      bookingSource: 'receptionist_walkin'
    });
    this.showWalkin.set(false);
    this.toast.success(this.i18n.t('book.bookingSuccess'));
  }

  async checkIn(appt: Appointment): Promise<void> {
    await this.apptService.updateStatus(appt.id, 'checked_in');
    this.toast.success(this.i18n.t('status.checked_in'));
  }

  async collectCash(appt: Appointment): Promise<void> {
    await this.apptService.markPaymentStatus(appt.id, 'paid');
    this.toast.success(this.i18n.t('payStatus.paid'));
  }

  async cancelByReception(appt: Appointment): Promise<void> {
    await this.apptService.cancelAppointment({
      appointmentId: appt.id,
      reason: 'Cancelled by reception desk',
      cancelledBy: 'receptionist'
    });
    this.toast.info(this.i18n.t('status.cancelled'));
  }
}
