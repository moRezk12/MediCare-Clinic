import { Injectable, computed, inject } from '@angular/core';
import {
  Appointment,
  AppointmentStatus,
  BookingRequest,
  CancelRequest,
  IAppointmentRepository,
  MedicalAttachment,
  PaymentStatus,
  PolicyCheckResult,
  RescheduleRequest
} from '../models';
import { MockDatabaseService } from './mock-database.service';
import { ClinicService } from './clinic.service';

@Injectable({ providedIn: 'root' })
export class AppointmentService implements IAppointmentRepository {
  private readonly db = inject(MockDatabaseService);
  private readonly clinicService = inject(ClinicService);

  readonly appointments = computed(() => this.db.state().appointments);

  getAll(): Appointment[] {
    return this.appointments();
  }

  getByPatient(patientId: string): Appointment[] {
    return this.sortByDateDesc(this.appointments().filter((a) => a.patientId === patientId));
  }

  getByDoctor(doctorId: string): Appointment[] {
    return this.sortByDateDesc(this.appointments().filter((a) => a.doctorId === doctorId));
  }

  getByClinic(clinicId: string): Appointment[] {
    return this.sortByDateDesc(this.appointments().filter((a) => a.clinicId === clinicId));
  }

  isUpcoming(appt: Appointment): boolean {
    if (appt.status === 'completed' || appt.status === 'cancelled') return false;
    const apptTime = this.getAppointmentDateTime(appt).getTime();
    return apptTime >= Date.now() - 3 * 60 * 60 * 1000;
  }

  getAppointmentDateTime(appt: Appointment): Date {
    const [y, m, d] = appt.date.split('-').map(Number);
    const [hh, mm] = appt.time.split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm, 0, 0);
  }

  async createBooking(request: BookingRequest): Promise<Appointment> {
    const clinic = this.clinicService.getClinicById(request.clinicId);
    const doctor = this.clinicService.getDoctorById(request.doctorId);
    if (!clinic || !doctor) throw new Error('CLINIC_OR_DOCTOR_NOT_FOUND');

    const specialty = this.clinicService.getSpecialtyById(doctor.specialtyId);
    const schedule = this.clinicService.getScheduleConfig(doctor.id);

    const conflict = this.appointments().some(
      (a) =>
        a.doctorId === request.doctorId &&
        a.date === request.date &&
        a.time === request.time &&
        a.status !== 'cancelled'
    );
    if (conflict) throw new Error('SLOT_ALREADY_BOOKED');

    const apptId = `appt_${Date.now()}`;
    const nowIso = new Date().toISOString();
    const visitType = request.visitType ?? 'consultation';
    const effectiveFee =
      visitType === 'follow_up'
        ? doctor.followUpIsFree
          ? 0
          : Math.max(0, doctor.followUpFee ?? 0)
        : doctor.consultationFee;

    const isFree = effectiveFee === 0;
    const isOnlinePaid =
      isFree ||
      request.paymentMethod === 'online_card' ||
      request.paymentMethod === 'online_wallet';

    const sameDayCount = this.appointments().filter(
      (a) => a.doctorId === doctor.id && a.date === request.date && a.status !== 'cancelled'
    ).length;

    const newAttachments: MedicalAttachment[] = (request.pendingAttachments ?? []).map((att, idx) => ({
      id: `att_${Date.now()}_${idx}`,
      patientId: request.patientId,
      appointmentId: apptId,
      doctorId: doctor.id,
      uploadedByRole: 'patient',
      category: att.category,
      title: att.title,
      fileName: att.fileName,
      mimeType: att.mimeType,
      fileSizeBytes: att.fileSizeBytes,
      dataUrl: att.dataUrl,
      notes: att.notes,
      uploadedAt: nowIso
    }));

    const newAppt: Appointment = {
      id: apptId,
      bookingCode: `MC-${Math.floor(1000 + Math.random() * 9000)}`,
      patientId: request.patientId,
      patientName: request.patientName,
      patientPhone: request.patientPhone,
      clinicId: clinic.id,
      clinicName: clinic.name,
      doctorId: doctor.id,
      doctorName: doctor.name,
      doctorTitle: doctor.title,
      specialtyName: specialty?.name ?? { ar: 'طب عام', en: 'General' },
      date: request.date,
      time: request.time,
      durationMinutes: schedule.slotDurationMinutes,
      status: 'confirmed',
      visitType,
      bookingSource: request.bookingSource,
      reasonForVisit: request.reasonForVisit || (visitType === 'follow_up' ? 'متابعة' : 'كشف طبي'),
      fee: effectiveFee,
      currency: doctor.currency,
      paymentMethod: request.paymentMethod,
      paymentStatus: isOnlinePaid ? 'paid' : 'pending',
      paymentRef: isFree
        ? 'FREE-FOLLOWUP'
        : isOnlinePaid
          ? `PAY-${String(Date.now()).slice(-6)}`
          : undefined,
      attachmentIds: newAttachments.map((a) => a.id),
      queueNumber: sameDayCount + 1,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    this.db.commit((s) => ({
      ...s,
      appointments: [newAppt, ...s.appointments],
      attachments: [...newAttachments, ...s.attachments]
    }));

    return newAppt;
  }

  checkCancellationPolicy(appointmentId: string): PolicyCheckResult {
    const appt = this.appointments().find((a) => a.id === appointmentId);
    if (!appt) {
      return { allowed: false, hoursRemaining: 0, requiredHours: 2, reasonKey: 'NOT_FOUND' };
    }
    if (appt.status === 'cancelled' || appt.status === 'completed') {
      return { allowed: false, hoursRemaining: 0, requiredHours: 2, reasonKey: 'STATUS_LOCKED' };
    }
    const schedule = this.clinicService.getScheduleConfig(appt.doctorId);
    const requiredHours = schedule.policy.minHoursBeforeCancel;
    const diffMs = this.getAppointmentDateTime(appt).getTime() - Date.now();
    const hoursRemaining = Number((diffMs / (1000 * 60 * 60)).toFixed(2));
    return {
      allowed: hoursRemaining >= requiredHours,
      hoursRemaining: Math.max(0, hoursRemaining),
      requiredHours
    };
  }

  checkReschedulePolicy(appointmentId: string): PolicyCheckResult {
    const appt = this.appointments().find((a) => a.id === appointmentId);
    if (!appt) {
      return { allowed: false, hoursRemaining: 0, requiredHours: 2, reasonKey: 'NOT_FOUND' };
    }
    if (appt.status === 'cancelled' || appt.status === 'completed') {
      return { allowed: false, hoursRemaining: 0, requiredHours: 2, reasonKey: 'STATUS_LOCKED' };
    }
    const schedule = this.clinicService.getScheduleConfig(appt.doctorId);
    if (!schedule.policy.allowPatientReschedule) {
      return { allowed: false, hoursRemaining: 0, requiredHours: schedule.policy.minHoursBeforeReschedule };
    }
    const requiredHours = schedule.policy.minHoursBeforeReschedule;
    const diffMs = this.getAppointmentDateTime(appt).getTime() - Date.now();
    const hoursRemaining = Number((diffMs / (1000 * 60 * 60)).toFixed(2));
    return {
      allowed: hoursRemaining >= requiredHours,
      hoursRemaining: Math.max(0, hoursRemaining),
      requiredHours
    };
  }

  async cancelAppointment(request: CancelRequest): Promise<Appointment> {
    const appt = this.appointments().find((a) => a.id === request.appointmentId);
    if (!appt) throw new Error('APPOINTMENT_NOT_FOUND');

    if (request.cancelledBy === 'patient') {
      const check = this.checkCancellationPolicy(request.appointmentId);
      if (!check.allowed) {
        throw new Error('POLICY_TIME_LOCKED');
      }
    }

    let updated: Appointment | undefined;
    this.db.commit((s) => ({
      ...s,
      appointments: s.appointments.map((a) => {
        if (a.id !== request.appointmentId) return a;
        updated = {
          ...a,
          status: 'cancelled',
          cancellationReason: request.reason,
          cancelledBy: request.cancelledBy,
          paymentStatus: a.paymentStatus === 'paid' ? 'refunded' : a.paymentStatus,
          updatedAt: new Date().toISOString()
        };
        return updated;
      })
    }));
    return updated!;
  }

  async rescheduleAppointment(request: RescheduleRequest): Promise<Appointment> {
    const appt = this.appointments().find((a) => a.id === request.appointmentId);
    if (!appt) throw new Error('APPOINTMENT_NOT_FOUND');

    if (request.requestedBy === 'patient') {
      const check = this.checkReschedulePolicy(request.appointmentId);
      if (!check.allowed) {
        throw new Error('POLICY_TIME_LOCKED');
      }
    }

    const conflict = this.appointments().some(
      (a) =>
        a.id !== request.appointmentId &&
        a.doctorId === appt.doctorId &&
        a.date === request.newDate &&
        a.time === request.newTime &&
        a.status !== 'cancelled'
    );
    if (conflict) throw new Error('SLOT_ALREADY_BOOKED');

    let updated: Appointment | undefined;
    this.db.commit((s) => ({
      ...s,
      appointments: s.appointments.map((a) => {
        if (a.id !== request.appointmentId) return a;
        updated = {
          ...a,
          date: request.newDate,
          time: request.newTime,
          status: 'confirmed',
          updatedAt: new Date().toISOString()
        };
        return updated;
      })
    }));
    return updated!;
  }

  async updateStatus(appointmentId: string, status: AppointmentStatus): Promise<Appointment> {
    let updated: Appointment | undefined;
    this.db.commit((s) => ({
      ...s,
      appointments: s.appointments.map((a) => {
        if (a.id !== appointmentId) return a;
        updated = { ...a, status, updatedAt: new Date().toISOString() };
        return updated;
      })
    }));
    if (!updated) throw new Error('APPOINTMENT_NOT_FOUND');
    return updated;
  }

  async markPaymentStatus(
    appointmentId: string,
    status: PaymentStatus,
    ref?: string
  ): Promise<Appointment> {
    let updated: Appointment | undefined;
    this.db.commit((s) => ({
      ...s,
      appointments: s.appointments.map((a) => {
        if (a.id !== appointmentId) return a;
        updated = {
          ...a,
          paymentStatus: status,
          paymentRef: ref ?? (status === 'paid' ? `CASH-${String(Date.now()).slice(-5)}` : a.paymentRef),
          updatedAt: new Date().toISOString()
        };
        return updated;
      })
    }));
    if (!updated) throw new Error('APPOINTMENT_NOT_FOUND');
    return updated;
  }

  private sortByDateDesc(list: Appointment[]): Appointment[] {
    return [...list].sort((a, b) => {
      const da = `${a.date} ${a.time}`;
      const db = `${b.date} ${b.time}`;
      return db.localeCompare(da);
    });
  }
}
