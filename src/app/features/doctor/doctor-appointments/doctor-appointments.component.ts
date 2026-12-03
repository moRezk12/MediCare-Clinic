import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Appointment,
  MedicalAttachment,
  MedicalHistoryFile,
  Prescription,
  UserAccount
} from '../../../core/models';
import {
  AppointmentService,
  AttachmentService,
  AuthService,
  I18nService,
  PrescriptionService,
  ToastService
} from '../../../core/services';
import { AttachmentModalComponent } from '../../../shared/components/attachment-modal/attachment-modal.component';
import { PrescriptionModalComponent } from '../../../shared/components/prescription-modal/prescription-modal.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { PrescriptionComposerModalComponent } from '../prescription-composer-modal/prescription-composer-modal.component';

@Component({
  selector: 'app-doctor-appointments',
  standalone: true,
  imports: [
    FormsModule,
    StatusBadgeComponent,
    PrescriptionComposerModalComponent,
    PrescriptionModalComponent,
    AttachmentModalComponent
  ],
  templateUrl: './doctor-appointments.component.html',
  styleUrl: './doctor-appointments.component.css'
})
export class DoctorAppointmentsComponent {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly apptService = inject(AppointmentService);
  private readonly attService = inject(AttachmentService);
  private readonly rxService = inject(PrescriptionService);
  private readonly toast = inject(ToastService);

  readonly activeTab = signal<'upcoming' | 'past'>('upcoming');
  readonly search = signal('');
  readonly composerTarget = signal<Appointment | null>(null);
  readonly previewRx = signal<Prescription | null>(null);
  readonly previewAttachment = signal<MedicalAttachment | null>(null);
  readonly inspectPatientHistory = signal<UserAccount | null>(null);

  private readonly doctorId = computed(() => this.auth.currentUser()?.doctorId || '');

  readonly allMine = computed(() => {
    const id = this.doctorId();
    return id ? this.apptService.getByDoctor(id) : [];
  });

  readonly upcomingList = computed(() =>
    this.allMine().filter((a) => this.apptService.isUpcoming(a))
  );

  readonly pastList = computed(() =>
    this.allMine().filter((a) => !this.apptService.isUpcoming(a))
  );

  readonly filteredList = computed(() => {
    const q = this.search().trim().toLowerCase();
    const base = this.activeTab() === 'upcoming' ? this.upcomingList() : this.pastList();
    if (!q) return base;
    return base.filter(
      (a) =>
        a.patientName.toLowerCase().includes(q) ||
        a.bookingCode.toLowerCase().includes(q) ||
        a.patientPhone.includes(q)
    );
  });

  readonly todayCount = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return this.allMine().filter((a) => a.date === today && a.status !== 'cancelled').length;
  });

  readonly completedCount = computed(
    () => this.allMine().filter((a) => a.status === 'completed').length
  );

  readonly rxCount = computed(() => {
    const id = this.doctorId();
    return id ? this.rxService.getByDoctor(id).length : 0;
  });

  getAttachments(apptId: string): MedicalAttachment[] {
    return this.attService.getByAppointment(apptId);
  }

  getRx(apptId: string): Prescription | undefined {
    return this.rxService.getByAppointment(apptId);
  }

  getPatientUser(patientId: string): UserAccount | undefined {
    return this.auth.getUserById(patientId);
  }

  previewHistoryFile(patientId: string, hf: MedicalHistoryFile): void {
    this.previewAttachment.set({
      id: hf.id,
      patientId,
      uploadedByRole: 'patient',
      category: 'report',
      title: hf.title,
      fileName: hf.fileName,
      mimeType: hf.mimeType,
      fileSizeBytes: hf.fileSizeBytes,
      dataUrl: hf.dataUrl,
      uploadedAt: hf.uploadedAt
    });
  }

  async setStatus(apptId: string, status: Appointment['status']): Promise<void> {
    await this.apptService.updateStatus(apptId, status);
    this.toast.success(this.i18n.t('status.' + status));
  }
}
