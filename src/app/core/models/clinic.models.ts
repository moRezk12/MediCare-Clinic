import { ClinicMode, LocalizedText } from './auth.models';

export interface Specialty {
  id: string;
  name: LocalizedText;
  icon: string;
}

export interface CancellationPolicy {
  minHoursBeforeCancel: number;
  minHoursBeforeReschedule: number;
  allowPatientReschedule: boolean;
}

export interface DaySchedule {
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  isOpen: boolean;
  startTime: string; // "09:00"
  endTime: string;   // "17:00"
  breakStart?: string;
  breakEnd?: string;
}

export interface VariableDateSchedule {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // "12:00"
  endTime: string;   // "20:00"
  breakStart?: string;
  breakEnd?: string;
  note?: string;
}

export interface DoctorScheduleConfig {
  doctorId: string;
  slotDurationMinutes: 15 | 20 | 30 | 45 | 60;
  weeklyDays: DaySchedule[]; // Fixed recurring weekly days
  variableDates: VariableDateSchedule[]; // Custom / variable dates (add/edit/delete)
  blockedDates: string[]; // YYYY-MM-DD
  policy: CancellationPolicy;
}

export interface TimeSlot {
  time: string; // "14:30"
  isAvailable: boolean;
  isPast: boolean;
  isBooked: boolean;
}

export interface AvailableDateOption {
  date: string; // YYYY-MM-DD
  availableCount: number;
  source: 'fixed' | 'variable';
  dayOfWeek?: number;
  startTime?: string;
  endTime?: string;
  note?: string;
}

export interface PatientScheduleGroups {
  fixedDays: AvailableDateOption[];
  variableDates: AvailableDateOption[];
}

export interface Clinic {
  id: string;
  mode: ClinicMode;
  name: LocalizedText;
  description: LocalizedText;
  city: LocalizedText;
  address: LocalizedText;
  phone: string;
  logoColor: string;
  rating: number;
  reviewCount: number;
  acceptsOnlinePayment: boolean;
  acceptsClinicPayment: boolean;
  ownerUserId: string;
  specialtyIds: string[];
  createdAt: string;
}

export interface DoctorProfile {
  id: string;
  userId: string;
  clinicId: string;
  mode: ClinicMode;
  name: LocalizedText;
  title: LocalizedText;
  bio: LocalizedText;
  specialtyId: string;
  consultationFee: number;
  followUpEnabled: boolean;
  followUpIsFree: boolean;
  followUpFee: number;
  currency: string;
  experienceYears: number;
  rating: number;
  reviewCount: number;
  avatarColor: string;
  avatarUrl?: string;
  qualifications: LocalizedText[];
  languages: string[];
  acceptsOnlinePayment: boolean;
  acceptsClinicPayment: boolean;
}

export interface DoctorReview {
  id: string;
  doctorId: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  patientAvatarUrl?: string;
  rating: number; // 1..5
  comment: string;
  createdAt: string;
}
