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

export interface DoctorScheduleConfig {
  doctorId: string;
  slotDurationMinutes: 15 | 20 | 30 | 45 | 60;
  weeklyDays: DaySchedule[];
  blockedDates: string[]; // YYYY-MM-DD
  policy: CancellationPolicy;
}

export interface TimeSlot {
  time: string; // "14:30"
  isAvailable: boolean;
  isPast: boolean;
  isBooked: boolean;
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
  currency: string;
  experienceYears: number;
  rating: number;
  reviewCount: number;
  avatarColor: string;
  qualifications: LocalizedText[];
  languages: string[];
  acceptsOnlinePayment: boolean;
  acceptsClinicPayment: boolean;
}
