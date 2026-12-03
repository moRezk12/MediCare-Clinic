export type UserRole =
  | 'patient'
  | 'private_doctor'
  | 'clinic_doctor'
  | 'clinic_admin'
  | 'receptionist';

export type ClinicMode = 'private' | 'group';

export type ReceptionistPermission =
  | 'view_appointments'
  | 'create_walkin_booking'
  | 'checkin_patient'
  | 'cancel_reschedule'
  | 'collect_payment'
  | 'view_patient_contact'
  | 'manage_queue';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface MedicalHistoryFile {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  dataUrl: string;
  uploadedAt: string;
}

export interface UserAccount {
  id: string;
  name: LocalizedText;
  email: string;
  phone: string;
  password: string; // Mock password for static demo; backend will hash/verify
  role: UserRole;
  avatarUrl?: string;
  clinicId?: string;
  doctorId?: string;
  permissions?: ReceptionistPermission[];
  medicalHistoryText?: string;
  medicalHistoryFiles?: MedicalHistoryFile[];
  isActive: boolean;
  createdAt: string;
}

export interface LoginCredentials {
  emailOrPhone: string;
  password: string;
}

export interface RegisterPayload {
  accountType: 'patient' | 'private_doctor' | 'group_clinic';
  nameAr: string;
  nameEn: string;
  email: string;
  phone: string;
  password: string;
  avatarUrl?: string;
  medicalHistoryText?: string;
  medicalHistoryFiles?: MedicalHistoryFile[];
  clinicNameAr?: string;
  clinicNameEn?: string;
  specialtyId?: string;
  cityAr?: string;
  cityEn?: string;
  consultationFee?: number;
}

export interface AuthSession {
  user: UserAccount;
  token: string;
  expiresAt: string;
}
