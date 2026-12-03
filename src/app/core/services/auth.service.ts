import { Injectable, computed, inject, signal } from '@angular/core';
import {
  AuthSession,
  IAuthRepository,
  LoginCredentials,
  ReceptionistPermission,
  RegisterPayload,
  UserAccount
} from '../models';
import { MockDatabaseService } from './mock-database.service';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService implements IAuthRepository {
  private readonly db = inject(MockDatabaseService);
  private readonly storage = inject(StorageService);
  private readonly SESSION_KEY = 'auth_session_v1';

  readonly session = signal<AuthSession | null>(null);
  readonly currentUser = computed(() => {
    const sess = this.session();
    if (!sess) return null;
    return this.db.state().users.find((u) => u.id === sess.user.id) ?? sess.user;
  });

  readonly isAuthenticated = computed(() => !!this.currentUser());

  constructor() {
    const saved = this.storage.get<AuthSession | null>(this.SESSION_KEY, null);
    if (saved) {
      const exists = this.db.state().users.find((u) => u.id === saved.user.id && u.isActive);
      if (exists) {
        this.session.set({ ...saved, user: exists });
      }
    }
  }

  getDemoAccounts(): UserAccount[] {
    return this.db.state().users.filter((u) => u.isActive);
  }

  getUserById(userId: string): UserAccount | undefined {
    return this.db.state().users.find((u) => u.id === userId);
  }

  async updateUserProfile(userId: string, patch: Partial<UserAccount>): Promise<UserAccount> {
    let updated: UserAccount | undefined;
    this.db.commit((s) => ({
      ...s,
      users: s.users.map((u) => {
        if (u.id !== userId) return u;
        updated = { ...u, ...patch };
        return updated;
      })
    }));
    if (!updated) throw new Error('USER_NOT_FOUND');

    const currentSess = this.session();
    if (currentSess && currentSess.user.id === userId) {
      const nextSess = { ...currentSess, user: updated };
      this.session.set(nextSess);
      this.storage.set(this.SESSION_KEY, nextSess);
    }
    return updated;
  }

  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const key = credentials.emailOrPhone.trim().toLowerCase();
    const user = this.db
      .state()
      .users.find(
        (u) =>
          u.isActive &&
          (u.email.toLowerCase() === key || u.phone === credentials.emailOrPhone.trim()) &&
          u.password === credentials.password
      );

    if (!user) {
      throw new Error('INVALID_CREDENTIALS');
    }

    return this.establishSession(user);
  }

  async quickLogin(userId: string): Promise<AuthSession> {
    const user = this.db.state().users.find((u) => u.id === userId && u.isActive);
    if (!user) {
      throw new Error('USER_NOT_FOUND');
    }
    return this.establishSession(user);
  }

  async register(payload: RegisterPayload): Promise<AuthSession> {
    const nowIso = new Date().toISOString();
    const userId = `u_${Date.now()}`;
    const emailLower = payload.email.trim().toLowerCase();

    const exists = this.db
      .state()
      .users.some((u) => u.email.toLowerCase() === emailLower || u.phone === payload.phone.trim());
    if (exists) {
      throw new Error('ACCOUNT_EXISTS');
    }

    if (payload.accountType === 'patient') {
      const newUser: UserAccount = {
        id: userId,
        name: { ar: payload.nameAr, en: payload.nameEn || payload.nameAr },
        email: emailLower,
        phone: payload.phone.trim(),
        password: payload.password,
        role: 'patient',
        avatarUrl: payload.avatarUrl,
        medicalHistoryText: payload.medicalHistoryText?.trim() || undefined,
        medicalHistoryFiles: payload.medicalHistoryFiles ?? [],
        isActive: true,
        createdAt: nowIso
      };
      this.db.commit((s) => ({ ...s, users: [...s.users, newUser] }));
      return this.establishSession(newUser);
    }

    const clinicId = `clinic_${Date.now()}`;
    const isPrivate = payload.accountType === 'private_doctor';
    const specialtyId = payload.specialtyId || 'spec_internal';

    const newClinic = {
      id: clinicId,
      mode: isPrivate ? ('private' as const) : ('group' as const),
      name: {
        ar: payload.clinicNameAr || (isPrivate ? `عيادة ${payload.nameAr}` : `مركز ${payload.nameAr} الطبي`),
        en: payload.clinicNameEn || (isPrivate ? `${payload.nameEn || payload.nameAr} Clinic` : `${payload.nameEn || payload.nameAr} Medical Center`)
      },
      description: {
        ar: isPrivate ? 'عيادة خاصة متخصصة' : 'مركز طبي متكامل بعدة تخصصات',
        en: isPrivate ? 'Specialized Private Practice' : 'Integrated Multi-Specialty Medical Group'
      },
      city: {
        ar: payload.cityAr || 'القاهرة',
        en: payload.cityEn || 'Cairo'
      },
      address: {
        ar: payload.cityAr || 'القاهرة',
        en: payload.cityEn || 'Cairo'
      },
      phone: payload.phone.trim(),
      logoColor: isPrivate ? 'from-teal-500 to-emerald-600' : 'from-sky-500 to-indigo-600',
      rating: 5.0,
      reviewCount: 0,
      acceptsOnlinePayment: true,
      acceptsClinicPayment: true,
      ownerUserId: userId,
      specialtyIds: [specialtyId],
      createdAt: nowIso
    };

    const doctorId = isPrivate ? `doc_${Date.now()}` : undefined;

    const newUser: UserAccount = {
      id: userId,
      name: { ar: payload.nameAr, en: payload.nameEn || payload.nameAr },
      email: emailLower,
      phone: payload.phone.trim(),
      password: payload.password,
      role: isPrivate ? 'private_doctor' : 'clinic_admin',
      avatarUrl: payload.avatarUrl,
      clinicId,
      doctorId,
      isActive: true,
      createdAt: nowIso
    };

    this.db.commit((s) => {
      const nextDoctors = [...s.doctors];
      const nextSchedules = [...s.schedules];

      if (isPrivate && doctorId) {
        nextDoctors.push({
          id: doctorId,
          userId,
          clinicId,
          mode: 'private',
          name: { ar: payload.nameAr, en: payload.nameEn || payload.nameAr },
          title: { ar: 'أخصائي / استشاري', en: 'Medical Specialist' },
          bio: { ar: 'طبيب مسجل حديثاً على المنصة.', en: 'Newly registered specialist on MediCare.' },
          specialtyId,
          consultationFee: payload.consultationFee || 350,
          followUpEnabled: true,
          followUpIsFree: false,
          followUpFee: 150,
          currency: 'EGP',
          experienceYears: 5,
          rating: 5.0,
          reviewCount: 0,
          avatarColor: 'bg-teal-600',
          avatarUrl: payload.avatarUrl,
          qualifications: [],
          languages: ['العربية', 'English'],
          acceptsOnlinePayment: true,
          acceptsClinicPayment: true
        });
        nextSchedules.push({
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
        });
      }

      return {
        ...s,
        users: [...s.users, newUser],
        clinics: [...s.clinics, newClinic],
        doctors: nextDoctors,
        schedules: nextSchedules
      };
    });

    return this.establishSession(newUser);
  }

  async logout(): Promise<void> {
    this.session.set(null);
    this.storage.remove(this.SESSION_KEY);
  }

  getCurrentSession(): AuthSession | null {
    return this.session();
  }

  hasPermission(permission: ReceptionistPermission): boolean {
    const user = this.currentUser();
    if (!user) return false;
    if (user.role === 'clinic_admin' || user.role === 'private_doctor') return true;
    if (user.role === 'receptionist') {
      return user.permissions?.includes(permission) ?? false;
    }
    return false;
  }

  getDefaultRouteForCurrentUser(): string {
    const role = this.currentUser()?.role;
    switch (role) {
      case 'patient':
        return '/patient/explore';
      case 'private_doctor':
      case 'clinic_doctor':
        return '/doctor/appointments';
      case 'clinic_admin':
        return '/clinic-admin/manage';
      case 'receptionist':
        return '/reception/desk';
      default:
        return '/auth/login';
    }
  }

  private establishSession(user: UserAccount): AuthSession {
    const session: AuthSession = {
      user,
      token: `mock_jwt_${user.id}_${Date.now()}`,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    };
    this.session.set(session);
    this.storage.set(this.SESSION_KEY, session);
    return session;
  }
}
