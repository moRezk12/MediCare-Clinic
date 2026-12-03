import { InjectionToken } from '@angular/core';
import {
  AuthSession,
  LoginCredentials,
  ReceptionistPermission,
  RegisterPayload,
  UserAccount
} from './auth.models';
import {
  AvailableDateOption,
  Clinic,
  DoctorProfile,
  DoctorReview,
  DoctorScheduleConfig,
  PatientScheduleGroups,
  Specialty,
  TimeSlot
} from './clinic.models';
import {
  Appointment,
  AppointmentStatus,
  BookingRequest,
  CancelRequest,
  PaymentStatus,
  PolicyCheckResult,
  RescheduleRequest
} from './appointment.models';
import {
  CreatePrescriptionPayload,
  MedicalAttachment,
  Prescription,
  UploadAttachmentPayload
} from './medical.models';

/**
 * API Repository Interfaces
 * -------------------------
 * Swap the static/localStorage implementations in app.config.ts with
 * HttpClient-based implementations when the real backend is ready.
 */

export interface IAuthRepository {
  login(credentials: LoginCredentials): Promise<AuthSession>;
  register(payload: RegisterPayload): Promise<AuthSession>;
  logout(): Promise<void>;
  getCurrentSession(): AuthSession | null;
  updateUserProfile(userId: string, patch: Partial<UserAccount>): Promise<UserAccount>;
  getUserById(userId: string): UserAccount | undefined;
}

export interface IClinicRepository {
  getSpecialties(): Specialty[];
  getClinics(): Clinic[];
  getClinicById(id: string): Clinic | undefined;
  getDoctors(): DoctorProfile[];
  getDoctorsByClinic(clinicId: string): DoctorProfile[];
  getDoctorById(id: string): DoctorProfile | undefined;
  updateDoctorProfile(doctorId: string, patch: Partial<DoctorProfile>): Promise<DoctorProfile>;
  getScheduleConfig(doctorId: string): DoctorScheduleConfig;
  updateScheduleConfig(config: DoctorScheduleConfig): Promise<DoctorScheduleConfig>;
  getAvailableDates(doctorId: string, daysAhead?: number): AvailableDateOption[];
  getPatientScheduleOptions(doctorId: string): PatientScheduleGroups;
  getAvailableSlots(doctorId: string, date: string): TimeSlot[];
  addDoctorToGroup(clinicId: string, doctor: Omit<DoctorProfile, 'id'>): Promise<DoctorProfile>;
}

export interface IReviewRepository {
  getReviewsByDoctor(doctorId: string): DoctorReview[];
  submitReview(payload: {
    appointmentId: string;
    doctorId: string;
    patientId: string;
    patientName: string;
    patientAvatarUrl?: string;
    rating: number;
    comment: string;
  }): Promise<DoctorReview>;
}

export interface IAppointmentRepository {
  getAll(): Appointment[];
  getByPatient(patientId: string): Appointment[];
  getByDoctor(doctorId: string): Appointment[];
  getByClinic(clinicId: string): Appointment[];
  createBooking(request: BookingRequest): Promise<Appointment>;
  checkCancellationPolicy(appointmentId: string): PolicyCheckResult;
  checkReschedulePolicy(appointmentId: string): PolicyCheckResult;
  cancelAppointment(request: CancelRequest): Promise<Appointment>;
  rescheduleAppointment(request: RescheduleRequest): Promise<Appointment>;
  updateStatus(appointmentId: string, status: AppointmentStatus): Promise<Appointment>;
  markPaymentStatus(appointmentId: string, status: PaymentStatus, ref?: string): Promise<Appointment>;
}

export interface IPrescriptionRepository {
  getByPatient(patientId: string): Prescription[];
  getByDoctor(doctorId: string): Prescription[];
  getByAppointment(appointmentId: string): Prescription | undefined;
  createPrescription(payload: CreatePrescriptionPayload): Promise<Prescription>;
}

export interface IAttachmentRepository {
  getByPatient(patientId: string): MedicalAttachment[];
  getByAppointment(appointmentId: string): MedicalAttachment[];
  uploadAttachment(payload: UploadAttachmentPayload): Promise<MedicalAttachment>;
  deleteAttachment(id: string): Promise<void>;
}

export interface IStaffRepository {
  getReceptionistsByClinic(clinicId: string): UserAccount[];
  createReceptionist(payload: {
    clinicId: string;
    nameAr: string;
    nameEn: string;
    email: string;
    phone: string;
    password: string;
    permissions: ReceptionistPermission[];
  }): Promise<UserAccount>;
  updateReceptionistPermissions(
    userId: string,
    permissions: ReceptionistPermission[]
  ): Promise<UserAccount>;
  toggleReceptionistActive(userId: string, isActive: boolean): Promise<UserAccount>;
}

export const AUTH_REPOSITORY = new InjectionToken<IAuthRepository>('AUTH_REPOSITORY');
export const CLINIC_REPOSITORY = new InjectionToken<IClinicRepository>('CLINIC_REPOSITORY');
export const REVIEW_REPOSITORY = new InjectionToken<IReviewRepository>('REVIEW_REPOSITORY');
export const APPOINTMENT_REPOSITORY = new InjectionToken<IAppointmentRepository>('APPOINTMENT_REPOSITORY');
export const PRESCRIPTION_REPOSITORY = new InjectionToken<IPrescriptionRepository>('PRESCRIPTION_REPOSITORY');
export const ATTACHMENT_REPOSITORY = new InjectionToken<IAttachmentRepository>('ATTACHMENT_REPOSITORY');
export const STAFF_REPOSITORY = new InjectionToken<IStaffRepository>('STAFF_REPOSITORY');
