import { Injectable, computed, inject } from '@angular/core';
import {
  IAttachmentRepository,
  MedicalAttachment,
  UploadAttachmentPayload
} from '../models';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class AttachmentService implements IAttachmentRepository {
  private readonly db = inject(MockDatabaseService);
  readonly attachments = computed(() => this.db.state().attachments);

  getByPatient(patientId: string): MedicalAttachment[] {
    return this.attachments().filter((a) => a.patientId === patientId);
  }

  getByAppointment(appointmentId: string): MedicalAttachment[] {
    return this.attachments().filter((a) => a.appointmentId === appointmentId);
  }

  async uploadAttachment(payload: UploadAttachmentPayload): Promise<MedicalAttachment> {
    const newAtt: MedicalAttachment = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      patientId: payload.patientId,
      appointmentId: payload.appointmentId,
      doctorId: payload.doctorId,
      uploadedByRole: payload.uploadedByRole ?? 'patient',
      category: payload.category,
      title: payload.title,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      fileSizeBytes: payload.fileSizeBytes,
      dataUrl: payload.dataUrl,
      notes: payload.notes,
      uploadedAt: new Date().toISOString()
    };

    this.db.commit((s) => ({
      ...s,
      attachments: [newAtt, ...s.attachments],
      appointments: payload.appointmentId
        ? s.appointments.map((a) =>
            a.id === payload.appointmentId
              ? { ...a, attachmentIds: [...a.attachmentIds, newAtt.id] }
              : a
          )
        : s.appointments
    }));

    return newAtt;
  }

  async deleteAttachment(id: string): Promise<void> {
    this.db.commit((s) => ({
      ...s,
      attachments: s.attachments.filter((a) => a.id !== id),
      appointments: s.appointments.map((a) => ({
        ...a,
        attachmentIds: a.attachmentIds.filter((attId) => attId !== id)
      }))
    }));
  }
}
