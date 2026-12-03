import { Injectable, computed } from '@angular/core';
import {
  Clinic,
  DoctorProfile,
  DoctorScheduleConfig,
  IClinicRepository,
  Specialty,
  TimeSlot,
  UserAccount
} from '../models';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class ClinicService implements IClinicRepository {
  readonly specialties = computed(() => this.db.state().specialties);
  readonly clinics = computed(() => this.db.state().clinics);
  readonly doctors = computed(() => this.db.state().doctors);

  constructor(private readonly db: MockDatabaseService) {}

  getSpecialties(): Specialty[] {
    return this.specialties();
  }

  getSpecialtyById(id: string): Specialty | undefined {
    return this.specialties().find((s) => s.id === id);
  }

  getClinics(): Clinic[] {
    return this.clinics();
  }

  getClinicById(id: string): Clinic | undefined {
    return this.clinics().find((c) => c.id === id);
  }

  getDoctors(): DoctorProfile[] {
    return this.doctors();
  }

  getDoctorsByClinic(clinicId: string): DoctorProfile[] {
    return this.doctors().filter((d) => d.clinicId === clinicId);
  }

  getDoctorById(id: string): DoctorProfile | undefined {
    return this.doctors().find((d) => d.id === id);
  }

  async updateDoctorProfile(
    doctorId: string,
    patch: Partial<DoctorProfile>
  ): Promise<DoctorProfile> {
    let updated: DoctorProfile | undefined;
    this.db.commit((s) => ({
      ...s,
      doctors: s.doctors.map((d) => {
        if (d.id !== doctorId) return d;
        updated = { ...d, ...patch };
        return updated;
      })
    }));
    if (!updated) throw new Error('DOCTOR_NOT_FOUND');
    return updated;
  }

  async updateClinicInfo(clinicId: string, patch: Partial<Clinic>): Promise<Clinic> {
    let updated: Clinic | undefined;
    this.db.commit((s) => ({
      ...s,
      clinics: s.clinics.map((c) => {
        if (c.id !== clinicId) return c;
        updated = { ...c, ...patch };
        return updated;
      })
    }));
    if (!updated) throw new Error('CLINIC_NOT_FOUND');
    return updated;
  }

  getScheduleConfig(doctorId: string): DoctorScheduleConfig {
    const found = this.db.state().schedules.find((sc) => sc.doctorId === doctorId);
    if (found) return found;
    return {
      doctorId,
      slotDurationMinutes: 30,
      weeklyDays: [0, 1, 2, 3, 4, 5, 6].map((d) => ({
        dayOfWeek: d,
        isOpen: d !== 5,
        startTime: '10:00',
        endTime: '18:00'
      })),
      blockedDates: [],
      policy: { minHoursBeforeCancel: 2, minHoursBeforeReschedule: 2, allowPatientReschedule: true }
    };
  }

  async updateScheduleConfig(config: DoctorScheduleConfig): Promise<DoctorScheduleConfig> {
    this.db.commit((s) => {
      const exists = s.schedules.some((sc) => sc.doctorId === config.doctorId);
      const schedules = exists
        ? s.schedules.map((sc) => (sc.doctorId === config.doctorId ? config : sc))
        : [...s.schedules, config];
      return { ...s, schedules };
    });
    return config;
  }

  getAvailableSlots(doctorId: string, dateStr: string): TimeSlot[] {
    const config = this.getScheduleConfig(doctorId);
    if (config.blockedDates.includes(dateStr)) {
      return [];
    }

    const [y, m, d] = dateStr.split('-').map(Number);
    const targetDate = new Date(y, m - 1, d);
    const dayOfWeek = targetDate.getDay();
    const dayCfg = config.weeklyDays.find((wd) => wd.dayOfWeek === dayOfWeek);
    if (!dayCfg || !dayCfg.isOpen) {
      return [];
    }

    const bookedTimes = new Set(
      this.db
        .state()
        .appointments.filter(
          (a) => a.doctorId === doctorId && a.date === dateStr && a.status !== 'cancelled'
        )
        .map((a) => a.time)
    );

    const startMins = this.toMinutes(dayCfg.startTime);
    const endMins = this.toMinutes(dayCfg.endTime);
    const breakStart = dayCfg.breakStart ? this.toMinutes(dayCfg.breakStart) : null;
    const breakEnd = dayCfg.breakEnd ? this.toMinutes(dayCfg.breakEnd) : null;
    const step = config.slotDurationMinutes;

    const now = new Date();
    const isToday =
      now.getFullYear() === y && now.getMonth() === m - 1 && now.getDate() === d;
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const slots: TimeSlot[] = [];
    for (let t = startMins; t + step <= endMins; t += step) {
      if (breakStart !== null && breakEnd !== null && t >= breakStart && t < breakEnd) {
        continue;
      }
      const timeLabel = this.fromMinutes(t);
      const isBooked = bookedTimes.has(timeLabel);
      const isPast = isToday && t <= nowMinutes + 15;
      slots.push({
        time: timeLabel,
        isBooked,
        isPast,
        isAvailable: !isBooked && !isPast
      });
    }
    return slots;
  }

  async addDoctorToGroup(
    clinicId: string,
    doctorInput: Omit<DoctorProfile, 'id'>
  ): Promise<DoctorProfile> {
    const newId = `doc_${Date.now()}`;
    const newDoc: DoctorProfile = { ...doctorInput, id: newId, clinicId };

    const userAccount: UserAccount = {
      id: doctorInput.userId,
      name: doctorInput.name,
      email: `${newId}@clinic.com`,
      phone: `010${String(Date.now()).slice(-8)}`,
      password: '123456',
      role: 'clinic_doctor',
      clinicId,
      doctorId: newId,
      isActive: true,
      createdAt: new Date().toISOString()
    };

    this.db.commit((s) => ({
      ...s,
      users: [...s.users, userAccount],
      doctors: [...s.doctors, newDoc],
      clinics: s.clinics.map((c) =>
        c.id === clinicId && !c.specialtyIds.includes(newDoc.specialtyId)
          ? { ...c, specialtyIds: [...c.specialtyIds, newDoc.specialtyId] }
          : c
      ),
      schedules: [
        ...s.schedules,
        {
          doctorId: newId,
          slotDurationMinutes: 30,
          weeklyDays: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
            dayOfWeek: day,
            isOpen: day !== 5,
            startTime: '10:00',
            endTime: '18:00'
          })),
          blockedDates: [],
          policy: { minHoursBeforeCancel: 2, minHoursBeforeReschedule: 2, allowPatientReschedule: true }
        }
      ]
    }));

    return newDoc;
  }

  private toMinutes(hhmm: string): number {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  private fromMinutes(total: number): string {
    const h = Math.floor(total / 60);
    const m = total % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
}
