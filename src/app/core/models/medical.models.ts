import { LocalizedText } from './auth.models';

export type PrescriptionFormat = 'text' | 'image' | 'pdf';

export interface MedicationItem {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface Prescription {
  id: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: LocalizedText;
  clinicName: LocalizedText;
  format: PrescriptionFormat;
  diagnosis?: string;
  medications: MedicationItem[];
  generalInstructions?: string;
  plainTextBody?: string;
  fileUrl?: string; // Base64 data URL or remote URL when backend is connected
  fileName?: string;
  mimeType?: string;
  issuedAt: string;
}

export interface CreatePrescriptionPayload {
  appointmentId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  format: PrescriptionFormat;
  diagnosis?: string;
  medications?: MedicationItem[];
  generalInstructions?: string;
  plainTextBody?: string;
  fileUrl?: string;
  fileName?: string;
  mimeType?: string;
}

export type AttachmentCategory = 'xray' | 'lab' | 'report';

export interface MedicalAttachment {
  id: string;
  patientId: string;
  appointmentId?: string;
  doctorId?: string;
  category: AttachmentCategory;
  title: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  dataUrl: string;
  notes?: string;
  uploadedAt: string;
}

export interface UploadAttachmentPayload {
  patientId: string;
  appointmentId?: string;
  doctorId?: string;
  category: AttachmentCategory;
  title: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  dataUrl: string;
  notes?: string;
}
