import { Injectable, computed, inject } from '@angular/core';
import {
  AvailableDateOption,
  Clinic,
  DoctorProfile,
  DoctorScheduleConfig,
  IClinicRepository,
  PatientScheduleGroups,
  Specialty,
  TimeSlot,
  UserAccount
} from '../models';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class ClinicService implements IClinicRepository {
  private readonly db = inject(MockDatabaseService);

  readonly specialties = computed(() => this.db.state().specialties);
  readonly clinics = computed(() => this.db.state().clinics);
  readonly doctors = computed(() => this.db.state().doctors);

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
      }),
      // Sync doctor avatarUrl back to their UserAccount if changed
      users: s.users.map((u) =>
        u.doctorId === doctorId && patch.avatarUrl !== undefined
          ? { ...u, avatarUrl: patch.avatarUrl }
          : u
      )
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
    if (found) {
      return {
        ...found,
        variableDates: found.variableDates ?? []
      };
    }
    return {
      doctorId,
      slotDurationMinutes: 30,
      weeklyDays: [0, 1, 2, 3, 4, 5, 6].map((d) => ({
        dayOfWeek: d,
        isOpen: d === 2 || d === 6,
        startTime: '10:00',
        endTime: '18:00'
      })),
      variableDates: [],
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

  /**
   * Returns only what the doctor explicitly configured, grouped into two separate sections:
   * 1) fixedDays: each enabled weekly recurring day appears ONCE ONLY (mapped to its next valid open date)
   * 2) variableDates: every non-recurring custom date added by the doctor
   */
  getPatientScheduleOptions(doctorId: string): PatientScheduleGroups {
    const config = this.getScheduleConfig(doctorId);
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const variableDateMap = new Map(
      (config.variableDates ?? []).map((v) => [v.date, v])
    );

    const fixedDays: AvailableDateOption[] = [];
    for (const wd of config.weeklyDays) {
      if (!wd.isOpen) continue;

      // Find the single nearest upcoming valid date for this fixed weekday (max 4 weeks lookahead)
      for (let offset = 0; offset < 28; offset++) {
        const candidate = new Date(today);
        candidate.setDate(today.getDate() + offset);
        if (candidate.getDay() !== wd.dayOfWeek) continue;

        const ymd = `${candidate.getFullYear()}-${String(candidate.getMonth() + 1).padStart(2, '0')}-${String(candidate.getDate()).padStart(2, '0')}`;
        if (config.blockedDates.includes(ymd) || variableDateMap.has(ymd)) {
          continue;
        }
        const slots = this.getAvailableSlots(doctorId, ymd);
        const openCount = slots.filter((s) => s.isAvailable).length;
        if (openCount > 0) {
          fixedDays.push({
            date: ymd,
            availableCount: openCount,
            source: 'fixed',
            dayOfWeek: wd.dayOfWeek,
            startTime: wd.startTime,
            endTime: wd.endTime
          });
          break; // Deduplicated: show this recurring weekday ONCE ONLY
        }
      }
    }

    const variableDates: AvailableDateOption[] = [];
    const sortedVar = [...(config.variableDates ?? [])].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    for (const v of sortedVar) {
      if (v.date < todayStr || config.blockedDates.includes(v.date)) continue;
      const slots = this.getAvailableSlots(doctorId, v.date);
      const openCount = slots.filter((s) => s.isAvailable).length;
      if (openCount > 0) {
        variableDates.push({
          date: v.date,
          availableCount: openCount,
          source: 'variable',
          startTime: v.startTime,
          endTime: v.endTime,
          note: v.note
        });
      }
    }

    return { fixedDays, variableDates };
  }

  /**
   * Returns only valid upcoming dates (combining Fixed weekly days & Variable specific dates)
   * that have at least 1 open slot.
   */
  getAvailableDates(doctorId: string, daysAhead = 21): AvailableDateOption[] {
    const config = this.getScheduleConfig(doctorId);
    const today = new Date();
    const dateSet = new Map<string, 'fixed' | 'variable'>();

    for (let i = 0; i < daysAhead; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (config.blockedDates.includes(ymd)) continue;

      const varEntry = config.variableDates?.find((v) => v.date === ymd);
      if (varEntry) {
        dateSet.set(ymd, 'variable');
        continue;
      }
      const fixedDay = config.weeklyDays.find((wd) => wd.dayOfWeek === d.getDay());
      if (fixedDay?.isOpen) {
        dateSet.set(ymd, 'fixed');
      }
    }

    // Also include any variable date beyond daysAhead if it's in the future
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    for (const v of config.variableDates ?? []) {
      if (v.date >= todayStr && !config.blockedDates.includes(v.date) && !dateSet.has(v.date)) {
        dateSet.set(v.date, 'variable');
      }
    }

    const options: AvailableDateOption[] = [];
    for (const [dateStr, source] of Array.from(dateSet.entries()).sort(([a], [b]) => a.localeCompare(b))) {
      const slots = this.getAvailableSlots(doctorId, dateStr);
      const openCount = slots.filter((s) => s.isAvailable).length;
      if (openCount > 0) {
        const varEntry = config.variableDates?.find((v) => v.date === dateStr);
        options.push({
          date: dateStr,
          availableCount: openCount,
          source,
          note: varEntry?.note
        });
      }
    }
    return options;
  }

  getAvailableSlots(doctorId: string, dateStr: string): TimeSlot[] {
    const config = this.getScheduleConfig(doctorId);
    if (config.blockedDates.includes(dateStr)) {
      return [];
    }

    const [y, m, d] = dateStr.split('-').map(Number);
    const targetDate = new Date(y, m - 1, d);
    const dayOfWeek = targetDate.getDay();

    // Variable schedule for a specific date takes precedence over fixed weekly schedule
    const variableCfg = config.variableDates?.find((v) => v.date === dateStr);
    const fixedCfg = config.weeklyDays.find((wd) => wd.dayOfWeek === dayOfWeek);

    const activeWindow = variableCfg
      ? {
          isOpen: true,
          startTime: variableCfg.startTime,
          endTime: variableCfg.endTime,
          breakStart: variableCfg.breakStart,
          breakEnd: variableCfg.breakEnd
        }
      : fixedCfg;

    if (!activeWindow || !activeWindow.isOpen) {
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

    const startMins = this.toMinutes(activeWindow.startTime);
    const endMins = this.toMinutes(activeWindow.endTime);
    const breakStart = activeWindow.breakStart ? this.toMinutes(activeWindow.breakStart) : null;
    const breakEnd = activeWindow.breakEnd ? this.toMinutes(activeWindow.breakEnd) : null;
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
            isOpen: day === 2 || day === 6,
            startTime: '10:00',
            endTime: '18:00'
          })),
          variableDates: [],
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
