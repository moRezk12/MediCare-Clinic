import { Injectable, computed, inject } from '@angular/core';
import {
  CreatePrescriptionPayload,
  IPrescriptionRepository,
  MedicalAttachment,
  Prescription
} from '../models';
import { MockDatabaseService } from './mock-database.service';
import { ClinicService } from './clinic.service';

@Injectable({ providedIn: 'root' })
export class PrescriptionService implements IPrescriptionRepository {
  private readonly db = inject(MockDatabaseService);
  private readonly clinicService = inject(ClinicService);

  readonly prescriptions = computed(() => this.db.state().prescriptions);

  getByPatient(patientId: string): Prescription[] {
    return this.prescriptions().filter((p) => p.patientId === patientId);
  }

  getByDoctor(doctorId: string): Prescription[] {
    return this.prescriptions().filter((p) => p.doctorId === doctorId);
  }

  getByAppointment(appointmentId: string): Prescription | undefined {
    return this.prescriptions().find((p) => p.appointmentId === appointmentId);
  }

  async createPrescription(payload: CreatePrescriptionPayload): Promise<Prescription> {
    const doctor = this.clinicService.getDoctorById(payload.doctorId);
    const clinic = doctor ? this.clinicService.getClinicById(doctor.clinicId) : undefined;
    const rxId = `rx_${Date.now()}`;
    const nowIso = new Date().toISOString();

    const doctorAttachments: MedicalAttachment[] = (payload.additionalAttachments ?? []).map(
      (att, idx) => ({
        id: `att_doc_${Date.now()}_${idx}`,
        patientId: payload.patientId,
        appointmentId: payload.appointmentId,
        doctorId: payload.doctorId,
        uploadedByRole: 'doctor',
        category: att.category,
        title: att.title,
        fileName: att.fileName,
        mimeType: att.mimeType,
        fileSizeBytes: att.fileSizeBytes,
        dataUrl: att.dataUrl,
        notes: att.notes,
        uploadedAt: nowIso
      })
    );

    const rx: Prescription = {
      id: rxId,
      appointmentId: payload.appointmentId,
      patientId: payload.patientId,
      patientName: payload.patientName,
      doctorId: payload.doctorId,
      doctorName: doctor?.name ?? { ar: 'الطبيب', en: 'Doctor' },
      clinicName: clinic?.name ?? { ar: 'العيادة', en: 'Clinic' },
      format: payload.format,
      diagnosis: payload.diagnosis,
      medications: payload.medications ?? [],
      generalInstructions: payload.generalInstructions,
      plainTextBody: payload.plainTextBody,
      fileUrl: payload.fileUrl,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      attachedScanIds: doctorAttachments.map((a) => a.id),
      issuedAt: nowIso.slice(0, 10)
    };

    this.db.commit((s) => ({
      ...s,
      attachments: [...doctorAttachments, ...s.attachments],
      prescriptions: [
        rx,
        ...s.prescriptions.filter((existing) => existing.appointmentId !== payload.appointmentId)
      ],
      appointments: s.appointments.map((a) =>
        a.id === payload.appointmentId
          ? {
              ...a,
              prescriptionId: rxId,
              attachmentIds: [...a.attachmentIds, ...doctorAttachments.map((d) => d.id)],
              status:
                a.status === 'confirmed' || a.status === 'in_progress' || a.status === 'checked_in'
                  ? 'completed'
                  : a.status,
              updatedAt: nowIso
            }
          : a
      )
    }));

    return rx;
  }
}
