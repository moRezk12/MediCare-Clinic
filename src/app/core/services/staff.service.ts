import { Injectable } from '@angular/core';
import { IStaffRepository, ReceptionistPermission, UserAccount } from '../models';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class StaffService implements IStaffRepository {
  readonly allPermissions: ReceptionistPermission[] = [
    'view_appointments',
    'create_walkin_booking',
    'checkin_patient',
    'cancel_reschedule',
    'collect_payment',
    'view_patient_contact',
    'manage_queue'
  ];

  constructor(private readonly db: MockDatabaseService) {}

  getReceptionistsByClinic(clinicId: string): UserAccount[] {
    return this.db
      .state()
      .users.filter((u) => u.role === 'receptionist' && u.clinicId === clinicId);
  }

  async createReceptionist(payload: {
    clinicId: string;
    nameAr: string;
    nameEn: string;
    email: string;
    phone: string;
    password: string;
    permissions: ReceptionistPermission[];
  }): Promise<UserAccount> {
    const newRec: UserAccount = {
      id: `u_rec_${Date.now()}`,
      name: { ar: payload.nameAr, en: payload.nameEn || payload.nameAr },
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
      password: payload.password || '123456',
      role: 'receptionist',
      clinicId: payload.clinicId,
      permissions: payload.permissions,
      isActive: true,
      createdAt: new Date().toISOString()
    };

    this.db.commit((s) => ({
      ...s,
      users: [...s.users, newRec]
    }));

    return newRec;
  }

  async updateReceptionistPermissions(
    userId: string,
    permissions: ReceptionistPermission[]
  ): Promise<UserAccount> {
    let updated: UserAccount | undefined;
    this.db.commit((s) => ({
      ...s,
      users: s.users.map((u) => {
        if (u.id !== userId) return u;
        updated = { ...u, permissions: [...permissions] };
        return updated;
      })
    }));
    if (!updated) throw new Error('STAFF_NOT_FOUND');
    return updated;
  }

  async toggleReceptionistActive(userId: string, isActive: boolean): Promise<UserAccount> {
    let updated: UserAccount | undefined;
    this.db.commit((s) => ({
      ...s,
      users: s.users.map((u) => {
        if (u.id !== userId) return u;
        updated = { ...u, isActive };
        return updated;
      })
    }));
    if (!updated) throw new Error('STAFF_NOT_FOUND');
    return updated;
  }
}
