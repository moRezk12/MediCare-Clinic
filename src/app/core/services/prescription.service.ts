import { Injectable, computed } from '@angular/core';
import {
  CreatePrescriptionPayload,
  IPrescriptionRepository,
  Prescription
} from '../models';
import { MockDatabaseService } from './mock-database.service';
import { ClinicService } from './clinic.service';

@Injectable({ providedIn: 'root' })
export class PrescriptionService implements IPrescriptionRepository {
  readonly prescriptions = computed(() => this.db.state().prescriptions);

  constructor(
    private readonly db: MockDatabaseService,
    private readonly clinicService: ClinicService
  ) {}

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
      issuedAt: new Date().toISOString().slice(0, 10)
    };

    this.db.commit((s) => ({
      ...s,
      prescriptions: [
        rx,
        ...s.prescriptions.filter((existing) => existing.appointmentId !== payload.appointmentId)
      ],
      appointments: s.appointments.map((a) =>
        a.id === payload.appointmentId
          ? {
              ...a,
              prescriptionId: rxId,
              status: a.status === 'confirmed' || a.status === 'in_progress' || a.status === 'checked_in'
                ? 'completed'
                : a.status,
              updatedAt: new Date().toISOString()
            }
          : a
      )
    }));

    return rx;
  }
}
