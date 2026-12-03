import { LocalizedText } from './auth.models';

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'checked_in'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'online_card' | 'online_wallet' | 'clinic_cash';
export type PaymentStatus = 'pending' | 'paid' | 'refunded';
export type BookingSource = 'patient_by_doctor' | 'patient_by_clinic' | 'receptionist_walkin';
export type VisitType = 'consultation' | 'follow_up';

export interface Appointment {
  id: string;
  bookingCode: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  clinicId: string;
  clinicName: LocalizedText;
  doctorId: string;
  doctorName: LocalizedText;
  doctorTitle: LocalizedText;
  specialtyName: LocalizedText;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMinutes: number;
  status: AppointmentStatus;
  visitType?: VisitType;
  bookingSource: BookingSource;
  reasonForVisit: string;
  notes?: string;
  fee: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  attachmentIds: string[];
  prescriptionId?: string;
  reviewId?: string;
  queueNumber?: number;
  cancellationReason?: string;
  cancelledBy?: 'patient' | 'doctor' | 'receptionist';
  createdAt: string;
  updatedAt: string;
}

export interface BookingRequest {
  patientId: string;
  patientName: string;
  patientPhone: string;
  clinicId: string;
  doctorId: string;
  date: string;
  time: string;
  visitType?: VisitType;
  reasonForVisit: string;
  paymentMethod: PaymentMethod;
  bookingSource: BookingSource;
  cardLast4?: string;
  walletNumber?: string;
  pendingAttachments?: Array<{
    category: 'xray' | 'lab' | 'report';
    title: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    dataUrl: string;
    notes?: string;
  }>;
}

export interface RescheduleRequest {
  appointmentId: string;
  newDate: string;
  newTime: string;
  requestedBy: 'patient' | 'receptionist' | 'doctor';
}

export interface CancelRequest {
  appointmentId: string;
  reason: string;
  cancelledBy: 'patient' | 'receptionist' | 'doctor';
}

export interface PolicyCheckResult {
  allowed: boolean;
  hoursRemaining: number;
  requiredHours: number;
  reasonKey?: string;
}
